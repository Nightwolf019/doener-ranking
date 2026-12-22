import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson, setze, alle } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
const speichern = s => s.getByRole('button', { name: 'Bewertung speichern' });
async function neu(s, name) {
  await s.goto(t.url + '#/bewerten'); await s.getByLabel('Welcher Laden?').selectOption({ label: '+ Neuer Laden' });
  await s.getByLabel('Name des Ladens').fill(name);
}
const gespeichert = (s, name) => s.evaluate(n => {
  const d = JSON.parse(localStorage.getItem('doener-vorschau-v1')); const l = d.laeden.filter(x => x.name === n);
  return { laeden: l.length, bewertungen: d.bewertungen.filter(b => l.some(x => x.id === b.ladenId)) };
}, name);

test('neuer Laden mit Preis, Stempel zeigt Note, Konfetti ab 9,0', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference' }); await alsPerson(s, t.url);
  await neu(s, 'Testgrill'); await s.getByLabel('Was hat’s gekostet?').fill('7,50');
  await setze(s, alle(9)); await speichern(s).click();
  await s.locator('.stempel', { hasText: '9,0' }).waitFor();
  await s.locator('.konfetti').first().waitFor({ state: 'attached' });
  const g = await gespeichert(s, 'Testgrill');
  assert.equal(g.bewertungen.length, 1); assert.equal(g.bewertungen[0].preis, 7.5);
  await s.getByRole('button', { name: 'Zum Laden' }).click();
  await s.getByText('7,50 €').first().waitFor();
});
test('8,9 ohne Konfetti; doppeltes Tippen speichert einmal', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference' }); await alsPerson(s, t.url); await neu(s, 'Doppelt');
  await setze(s, { ...alle(9), Brot: 8 });
  await speichern(s).evaluate(k => { k.click(); k.click(); });
  await s.locator('.stempel', { hasText: '8,9' }).waitFor();
  assert.equal(await s.locator('.konfetti').count(), 0);
  const g = await gespeichert(s, 'Doppelt'); assert.equal(g.laeden, 1); assert.equal(g.bewertungen.length, 1);
});
test('unsinniger Preis und fehlender Laden werden gemeldet, nichts gespeichert', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten');
  await speichern(s).click(); await s.getByText('Wähle zuerst einen Laden.').waitFor();
  await neu(s, 'Unsinn'); await setze(s, alle(5)); await s.getByLabel('Was hat’s gekostet?').fill('zu viel'); await speichern(s).click();
  await s.getByText('Bitte einen Betrag wie 7,50 eingeben.').waitFor();
  assert.equal((await gespeichert(s, 'Unsinn')).laeden, 0);
});
test('gleicher Laden wird nicht doppelt angelegt', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await neu(s, ' goldener spieß '); await s.getByLabel('Adresse').fill('altstadt');
  await setze(s, alle(5)); await speichern(s).click(); await s.locator('.stempel').waitFor();
  assert.equal(await s.evaluate(() => JSON.parse(localStorage.getItem('doener-vorschau-v1')).laeden.length), 5);
});
test('Regler per Tastatur; eigene Bewertung ändern und löschen, fremde nicht', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten/demo-4'); await setze(s, alle(5));
  await s.getByLabel('Fleisch', { exact: true }).focus(); await s.keyboard.press('End');
  assert.equal(await s.getByLabel('Fleisch', { exact: true }).inputValue(), '10');
  await speichern(s).click(); await s.locator('.stempel', { hasText: '6,0' }).waitFor();
  await s.getByRole('button', { name: 'Zum Laden' }).click();
  await s.getByRole('heading', { name: 'Drehmoment' }).waitFor();
  assert.equal(await s.getByRole('link', { name: 'Ändern' }).count(), 1);
  await s.getByRole('link', { name: 'Ändern' }).click();
  assert.equal(await s.getByLabel('Fleisch', { exact: true }).inputValue(), '10');
  await s.getByLabel('Kommentar').fill('Nachtrag'); await s.getByRole('button', { name: 'Änderung speichern' }).click();
  await s.getByRole('button', { name: 'Zum Laden' }).click(); await s.getByText('Nachtrag').waitFor();
  await s.getByRole('button', { name: 'Löschen', exact: true }).click(); await s.getByText('Nachtrag').waitFor({ state: 'detached' });
  await s.getByText('Noch eingewickelt').waitFor(); // ohne eigene Bewertung wieder verdeckt
  await s.getByRole('button', { name: 'Rückgängig' }).click(); await s.getByText('Nachtrag').waitFor();
});
test('Regler starten leer: offene werden genannt, ein Tipp auf den Startpunkt zählt', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten/demo-5');
  assert.equal(await s.locator('.live-note').textContent(), '0 von 9');
  await setze(s, Object.fromEntries(Object.entries(alle(8)).filter(([n]) => !['Brot', 'Salat'].includes(n))));
  await speichern(s).click(); await s.getByText('Noch offen: Brot, Salat.').waitFor();
  assert.equal(await s.evaluate(() => document.activeElement.id), 'r-brot'); assert.equal(await s.locator('.stempel').count(), 0);
  const brot = s.getByLabel('Brot', { exact: true }), k = await brot.boundingBox();
  await s.mouse.click(k.x + 16 + (k.width - 32) * 4 / 9, k.y + k.height / 2); // echter Mausklick auf den Daumen bei 5
  assert.match(await s.locator('#s-brot').textContent(), /5$/);
  await s.getByLabel('Salat', { exact: true }).focus(); await s.keyboard.press('Space'); assert.match(await s.locator('#s-salat').textContent(), /5$/);
  await speichern(s).click(); await s.locator('.stempel').waitFor();
});
test('weggelassene Soße zählt nicht mit und steht als Strich in der Tabelle', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten/demo-5'); await setze(s, { ...alle(8), Soße: 1 });
  await s.getByRole('button', { name: 'Ohne Soße' }).click(); assert.equal(await s.locator('.live-note').textContent(), '8,0');
  await speichern(s).click(); await s.locator('.stempel', { hasText: '8,0' }).waitFor(); await s.getByRole('button', { name: 'Zum Laden' }).click();
  await s.getByText('Alle Werte als Tabelle').click(); assert.match(await s.getByRole('row', { name: /^Soße/ }).textContent(), /–/);
});
test('Yufka vegetarisch: andere Namen, wird gespeichert und beim nächsten Mal vorbelegt', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference' }); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten/demo-5');
  await s.getByRole('radio', { name: 'Yufka' }).check(); await s.getByRole('radio', { name: 'Vegetarisch' }).check();
  const { Brot, Fleisch, ...rest } = alle(7); await setze(s, { ...rest, Teig: 7, 'Veggie-Füllung': 7 });
  await speichern(s).click(); await s.locator('.stempel').waitFor();
  const b = (await s.evaluate(() => JSON.parse(localStorage.getItem('doener-vorschau-v1')).bewertungen)).at(-1); assert.deepEqual([b.gericht, b.veggie], ['Yufka', true]);
  await s.getByRole('button', { name: 'Zum Laden' }).click(); await s.getByText('Yufka, vegetarisch').waitFor();
  await s.goto(t.url + '#/bewerten'); assert.ok(await s.getByRole('radio', { name: 'Yufka' }).isChecked()); assert.ok(await s.getByRole('radio', { name: 'Vegetarisch' }).isChecked());
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
