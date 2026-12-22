import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
const treffer = (name, street) => ({ type: 'Feature', properties: { name, street, housenumber: '5', postcode: '50667', city: 'Köln' }, geometry: { type: 'Point', coordinates: [6.95, 50.94] } });
async function mitSuche(antwort) {
  const s = await t.seite(), anfragen = [];
  await s.route('https://photon.komoot.io/**', r => { anfragen.push(r.request().url()); return antwort ? r.fulfill({ json: { features: antwort } }) : r.abort(); });
  await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten'); await s.getByLabel('Welcher Laden?').selectOption({ label: '+ Neuer Laden' });
  return { s, anfragen };
}
const daten = s => s.evaluate(() => JSON.parse(localStorage.getItem('doener-vorschau-v1')));
const abgeben = async s => { if (await s.locator('.regler.offen').count()) await s.locator('.regler input').evaluateAll(l => l.forEach(e => e.click())); await s.getByRole('button', { name: 'Bewertung speichern' }).click(); await s.locator('.stempel').waitFor(); };

test('Vorschlag wählen füllt Name und Adresse, Gericht wird gespeichert und gezeigt', async () => {
  const { s, anfragen } = await mitSuche([treffer('Kölner Kebap', 'Domstraße'), treffer('<b>Zwei</b>', 'Ring')]);
  await s.getByLabel('Name des Ladens').pressSequentially('Kölner', { delay: 20 });
  await s.locator('.vorschlaege li', { hasText: 'Kölner Kebap' }).waitFor();
  assert.equal(anfragen.length, 1); // nicht je Buchstabe
  assert.ok(await s.locator('.vorschlaege li', { hasText: '<b>Zwei</b>' }).isVisible());
  await s.keyboard.press('ArrowDown'); await s.keyboard.press('Enter');
  assert.equal(await s.getByLabel('Name des Ladens').inputValue(), 'Kölner Kebap');
  assert.equal(await s.getByLabel('Adresse').inputValue(), 'Domstraße 5, 50667 Köln');
  await s.getByRole('radio', { name: 'Yufka' }).check(); await abgeben(s);
  const d = await daten(s), l = d.laeden.at(-1), b = d.bewertungen.at(-1);
  assert.deepEqual([l.name, l.ort, l.lat, l.lon, b.gericht], ['Kölner Kebap', 'Domstraße 5, 50667 Köln', 50.94, 6.95, 'Yufka']);
  await s.getByRole('button', { name: 'Zum Laden' }).click(); await s.getByText('Yufka').first().waitFor();
  assert.match(await s.getByRole('link', { name: /Domstraße/ }).getAttribute('href'), /^https:\/\/www\.google\.com\/maps/);
});
test('Enter ohne Auswahl schickt nichts ab; geänderte Adresse verwirft Koordinaten; eigenes Gericht', async () => {
  const { s } = await mitSuche([treffer('Kölner Kebap', 'Domstraße')]);
  await s.getByLabel('Name des Ladens').fill('Kölner'); await s.locator('.vorschlaege li').first().click();
  await s.getByLabel('Adresse').fill('Andere Straße 1');
  await s.getByRole('radio', { name: 'Etwas anderes' }).check(); await abgeben_leer(s);
  await s.getByLabel('Was genau?').fill('Börek'); await abgeben(s);
  const d = await daten(s); assert.equal(d.laeden.at(-1).lat, null); assert.equal(d.bewertungen.at(-1).gericht, 'Börek');
});
async function abgeben_leer(s) { await s.getByRole('button', { name: 'Bewertung speichern' }).click(); await s.getByText('Was hast du gegessen?').waitFor(); }
test('Laden aus der eigenen Liste wird übernommen statt doppelt angelegt', async () => {
  const { s } = await mitSuche([]);
  await s.getByLabel('Name des Ladens').fill('kosmos'); await s.locator('.vorschlaege li', { hasText: 'Kebap Kosmos' }).click();
  assert.equal(await s.getByLabel('Welcher Laden?').inputValue(), 'demo-2');
});
test('Suche nicht erreichbar: von Hand geht es weiter', async () => {
  const { s } = await mitSuche(null);
  await s.getByLabel('Name des Ladens').fill('Handarbeit'); await s.getByText('Vorschläge sind gerade nicht erreichbar').waitFor();
  await s.getByLabel('Adresse').fill('Irgendwo 1'); await abgeben(s);
  assert.equal((await daten(s)).laeden.at(-1).name, 'Handarbeit');
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
