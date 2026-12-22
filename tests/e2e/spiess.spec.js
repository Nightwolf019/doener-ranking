import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson, fremde } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
test('neunter Laden steht unter dem Spieß', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  await s.evaluate(async () => { const { storeLokal } = await import('./js/store-lokal.js'); const st = storeLokal(localStorage); for (let i = 0; i < 6; i++) st.ladenSpeichern({ id: 'v' + i, name: 'Viel ' + i, ort: '', von: 'x', erstellt: 1 }); });
  await fremde(s, [0, 1, 2, 3, 4, 5].flatMap(i => ['a', 'b'].map(personId => ({ ladenId: 'v' + i, personId, note: 3 }))));
  await s.locator('.schicht').nth(7).waitFor(); assert.equal(await s.locator('.schicht').count(), 8);
  assert.deepEqual(await s.locator('.rest [data-platz]').evaluateAll(l => l.map(e => e.dataset.platz)), ['9', '10']);
});
test('Antippen schneidet und öffnet den Laden, Tastatur öffnet sofort; Intro einmal am Tag, Berührung überspringt', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference' }); await alsPerson(s, t.url);
  assert.equal(await s.evaluate(() => localStorage.getItem('doener-intro')?.length), 10);
  await s.mouse.click(200, 90); await s.waitForFunction(() => [...document.querySelectorAll('.schicht')].every(e => !e.style.opacity && !e.style.transform), null, { timeout: 600 });
  await s.locator('.schicht').first().click(); await s.getByRole('heading', { name: 'Goldener Spieß' }).waitFor();
  await s.goto(t.url + '#/'); await s.locator('.schicht').nth(1).focus(); await s.keyboard.press('Enter'); await s.getByRole('heading', { name: 'Kebap Kosmos' }).waitFor({ timeout: 500 });
});
test('Anhalten stoppt den Spieß', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference' }); await alsPerson(s, t.url); await s.waitForTimeout(2800);
  const bild = () => s.locator('.grill canvas').evaluate(c => c.toDataURL());
  const a = await bild(); await s.waitForTimeout(300); assert.notEqual(await bild(), a);
  await s.getByRole('button', { name: 'Spieß anhalten' }).click(); await s.mouse.move(5, 5); await s.waitForTimeout(700); const b = await bild(); await s.waitForTimeout(300); assert.equal(await bild(), b);
});
test('PC: Spieß bleibt links stehen, rechts der Laden', async () => {
  const s = await t.seite({ viewport: { width: 1440, height: 900 } }); await alsPerson(s, t.url); await s.getByRole('heading', { name: 'Goldener Spieß' }).waitFor();
  await s.locator('.schicht').nth(2).click(); await s.getByRole('heading', { name: 'Zum scharfen Eck' }).waitFor(); assert.ok(await s.locator('.spalte .grill').isVisible());
  await s.setViewportSize({ width: 390, height: 844 }); await s.locator('.spalte').waitFor({ state: 'hidden' }); assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
test('Person entfernen nimmt ihre Bewertungen mit und fragt neu, wer man ist', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await fremde(s, [{ ladenId: 'demo-5', personId: 'p-testi' }]); await s.goto(t.url + '#/ich'); s.on('dialog', d => d.accept());
  await s.getByText('Person entfernen').click(); await s.getByLabel('Wen?').selectOption({ label: 'Testi' }); await s.getByRole('button', { name: 'Person löschen' }).click();
  await s.getByText('Wer bist du?').waitFor(); const d = await s.evaluate(() => JSON.parse(localStorage.getItem('doener-vorschau-v1')));
  assert.ok(!d.personen.some(p => p.id === 'p-testi') && !d.bewertungen.some(b => b.personId === 'p-testi'));
});
test('während die App zu war gelöscht: beim nächsten Start neu fragen', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  await s.evaluate(() => { const k = 'doener-vorschau-v1', d = JSON.parse(localStorage.getItem(k)); d.personen = d.personen.filter(p => p.id !== 'p-testi'); localStorage.setItem(k, JSON.stringify(d)); });
  await s.reload(); await s.getByText('Wer bist du?').waitFor();
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
