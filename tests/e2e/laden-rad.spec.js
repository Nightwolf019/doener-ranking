import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
const nur = (s, n) => s.evaluate(n => {
  const k = 'doener-vorschau-v1', d = { personen: [{ id: 'p-testi', name: 'Testi', avatar: '🥙' }], laeden: Array.from({ length: n }, (_, i) => ({ id: 'l' + i, name: 'Laden ' + i, ort: '', von: 'x', erstellt: i })), bewertungen: [] };
  localStorage.setItem(k, JSON.stringify(d));
}, n);

test('Ladenseite: eine Fläche je Person, Preis, Datum, Kommentar', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await s.goto(t.url + '#/laden/demo-1');
  assert.equal(await s.locator('.netz-flaeche').count(), 2);
  const text = await s.locator('main').textContent();
  for (const x of ['7,50 €', '12.12.2026', 'Das Brot! DAS BROT!', 'Service']) assert.ok(text.includes(x), x);
  await s.goto(t.url + '#/laden/gibtsnicht'); await s.getByText('Diesen Laden gibt es nicht').waitFor();
});
test('Laden umbenennen; löschen nur ohne Bewertungen', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); await nur(s, 1); await s.goto(t.url + '#/laden/l0'); await s.reload();
  s.on('dialog', d => d.accept());
  await s.getByText('Laden bearbeiten').click(); await s.getByLabel('Name des Ladens').fill('Umbenannt'); await s.getByRole('button', { name: 'Speichern' }).click();
  await s.getByRole('heading', { name: 'Umbenannt' }).waitFor();
  await s.getByText('Laden bearbeiten').click(); await s.getByRole('button', { name: 'Laden löschen' }).click();
  await s.getByText('Noch kein Laden').waitFor();
  const z = await t.seite(); await alsPerson(z, t.url); await z.goto(t.url + '#/laden/demo-1');
  await z.getByText('Laden bearbeiten').click(); assert.equal(await z.getByRole('button', { name: 'Laden löschen' }).count(), 0);
});
test('Rad: 0 Läden Hinweis, 1 Laden dieser, Zeiger zeigt auf Ergebnis', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  await nur(s, 0); await s.goto(t.url + '#/rad'); await s.reload(); await s.getByText('Das Rad ist noch leer').waitFor();
  for (const n of [1, 2, 7, 13]) {
    await nur(s, n); await s.reload(); await s.getByRole('button', { name: 'Drehen' }).click();
    const name = await s.locator('.rad-ergebnis strong').textContent();
    const amZeiger = await s.evaluate(() => {
      const r = document.querySelector('.rad').getBoundingClientRect();
      return document.elementsFromPoint(r.left + r.width / 2, r.top + r.height * 0.14).find(e => e.dataset.feld)?.dataset.feld;
    });
    assert.equal(amZeiger, name, n + ' Läden');
  }
});
const extern = (s, code) => s.evaluate(async c => {
  const { storeLokal } = await import('./js/store-lokal.js'); const st = storeLokal(localStorage);
  new Function('st', c)(st); dispatchEvent(new StorageEvent('storage', { key: 'doener-vorschau-v1' }));
}, code);
test('Löschen wirkt sofort, auch wenn „Laden bearbeiten“ offen ist; offene Tabelle und Eingaben bleiben', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  await extern(s, "st.bewertungSpeichern({ id: 'meine', ladenId: 'demo-4', personId: 'p-testi', gericht: 'Döner', werte: { brot: 5, fleisch: 5, sosse: 5, salat: 5, preis: 5, service: 5, aura: 5, nachbeben: 5, wieder: 5 }, preis: 5, datum: '2026-12-01', kommentar: 'Wegdamit', erstellt: 1 })");
  await s.goto(t.url + '#/laden/demo-4'); s.on('dialog', d => d.accept());
  await s.getByText('Alle Werte als Tabelle').click(); await s.getByText('Laden bearbeiten').click(); await s.getByLabel('Name des Ladens').fill('Halbfertig');
  await s.getByRole('button', { name: 'Löschen', exact: true }).click(); await s.getByText('Wegdamit').waitFor({ state: 'detached' });
  assert.equal(await s.getByLabel('Name des Ladens').inputValue(), 'Halbfertig');
  assert.ok(await s.locator('table').isVisible());
});
test('Radergebnis übersteht neue Läden; Konfetti macht die Seite nicht breiter', async () => {
  const s = await t.seite({ reducedMotion: 'no-preference', isMobile: true, hasTouch: true }); await alsPerson(s, t.url); await nur(s, 3); await s.goto(t.url + '#/rad'); await s.reload();
  await s.getByRole('button', { name: 'Drehen' }).click(); await s.locator('.konfetti').first().waitFor({ state: 'attached' }); await s.waitForTimeout(500);
  assert.equal(await s.evaluate(() => innerWidth), 390); assert.ok(await s.evaluate(() => document.documentElement.scrollWidth) <= 390);
  await extern(s, "st.ladenSpeichern({ id: 'zz', name: 'Nachzügler', ort: '', von: 'x', erstellt: 1 })"); await s.waitForTimeout(100);
  assert.ok(await s.locator('.rad-ergebnis strong').isVisible());
});
test('kaputte Adressen führen nicht zu leerer Seite', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  await s.goto(t.url + '#/laden/%'); await s.getByText('Diesen Laden gibt es nicht').waitFor();
  await s.goto(t.url + '#/toString'); await s.getByRole('heading', { name: 'Rangliste' }).waitFor();
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
