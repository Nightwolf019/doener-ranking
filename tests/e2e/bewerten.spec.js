import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson, setze, alle } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
const speichern = s => s.getByRole('button', { name: 'Bewertung abgeben' });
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
  await neu(s, 'Testgrill'); await s.getByLabel('Was hat er gekostet?').fill('7,50');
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
  await neu(s, 'Unsinn'); await s.getByLabel('Was hat er gekostet?').fill('zu viel'); await speichern(s).click();
  await s.getByText('Bitte einen Betrag wie 7,50 eingeben.').waitFor();
  assert.equal((await gespeichert(s, 'Unsinn')).laeden, 0);
});
test('gleicher Laden wird nicht doppelt angelegt', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await neu(s, ' goldener spieß '); await s.getByLabel('Stadtteil oder Straße').fill('altstadt');
  await speichern(s).click(); await s.locator('.stempel').waitFor();
  assert.equal(await s.evaluate(() => JSON.parse(localStorage.getItem('doener-vorschau-v1')).laeden.length), 5);
});
test('Regler per Tastatur; eigene Bewertung ändern und löschen, fremde nicht', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/bewerten/demo-4');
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
  s.on('dialog', d => d.accept());
  await s.getByRole('button', { name: 'Löschen' }).click(); await s.getByText('Nachtrag').waitFor({ state: 'detached' });
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
