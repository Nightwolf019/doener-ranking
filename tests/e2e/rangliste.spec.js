import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { starten, alsPerson } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
const namen = s => s.locator('[data-laden] .laden-name').allTextContents();

test('Name wählen, nach Neuladen weiter angemeldet, Reihenfolge nach Note', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  assert.ok(await s.getByText('Vorschau', { exact: false }).first().isVisible());
  await s.reload(); await s.getByRole('heading', { name: 'Rangliste' }).waitFor();
  const plaetze = await s.locator('[data-platz]').evaluateAll(l => l.map(e => [Number(e.dataset.platz), e.querySelector('.laden-name').textContent]).sort((a, b) => a[0] - b[0]).map(e => e[1]));
  assert.deepEqual(plaetze.slice(0, 2), ['Goldener Spieß', 'Kebap Kosmos']);
  assert.match(await s.locator('main').textContent(), /7,67 €/);
});
test('Bewertung aus anderem Fenster ordnet um, ohne Neuladen', async () => {
  const s = await t.seite(); await alsPerson(s, t.url);
  const zwei = await s.context().newPage(); await zwei.goto(t.url);
  await zwei.evaluate(async () => {
    const { storeLokal } = await import('./js/store-lokal.js'); const { KATEGORIEN } = await import('./js/logik.js');
    const st = storeLokal(localStorage);
    st.ladenSpeichern({ id: 'neu', name: 'Aufsteiger', ort: '', von: 'x', erstellt: 9 });
    for (const personId of ['x', 'y']) st.bewertungSpeichern({ id: 'nb' + personId, ladenId: 'neu', personId, werte: Object.fromEntries(KATEGORIEN.map(k => [k.id, 10])), preis: null, datum: '2026-12-22', kommentar: '', erstellt: 9 });
  });
  await s.locator('[data-platz="1"]', { hasText: 'Aufsteiger' }).waitFor();
});
test('Schadcode und Überlänge im Namen bleiben Text, nichts läuft seitlich heraus, leerer Laden ohne Note', async () => {
  const s = await t.seite({ viewport: { width: 360, height: 740 } }); await alsPerson(s, t.url);
  const boese = '<img src=x onerror=window.boese=1>', lang = 'Dönerkebabhausspezialitätenrestaurantbetriebsgesellschaft';
  for (const [i, name] of [boese, lang].entries()) {
    const z = await s.context().newPage(); await z.goto(t.url);
    await z.evaluate(async ([i, name]) => {
      const { storeLokal } = await import('./js/store-lokal.js'); const { KATEGORIEN } = await import('./js/logik.js');
      const st = storeLokal(localStorage);
      st.ladenSpeichern({ id: 'b' + i, name, ort: name, von: 'x', erstellt: 9 });
      if (i) for (const personId of ['p-demo-mia', 'p-testi']) st.bewertungSpeichern({ id: 'nb' + personId, ladenId: 'b1', personId, werte: Object.fromEntries(KATEGORIEN.map(k => [k.id, 10])), preis: 99.99, datum: '2026-12-22', kommentar: name.repeat(6), erstellt: 9 });
    }, [i, name]); await z.close();
  }
  await s.locator('[data-laden="b0"]').waitFor();
  assert.ok((await namen(s)).includes(boese));
  assert.match(await s.locator('[data-laden="b0"]').textContent(), /Noch nicht bewertet/);
  assert.equal(await s.locator('[data-laden="b0"][data-platz]').count(), 0);
  for (const h of ['#/', '#/laden/b1', '#/laden/b0', '#/bewerten/b1', '#/rad', '#/ich']) {
    await s.goto(t.url + h); await s.waitForTimeout(150);
    assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + h);
    assert.ok(!(await s.locator('main').textContent()).includes('NaN'), h);
  }
  assert.equal(await s.evaluate(() => window.boese), undefined);
});
test('Filter: Yufka ordnet um, ohne Treffer hilft Zurücksetzen, dünn Belegtes steht darunter', async () => {
  const s = await t.seite(); await alsPerson(s, t.url); const oben = () => s.locator('.schicht .laden-name').allTextContents();
  assert.equal((await oben()).length, 4); assert.match(await s.locator('.rest').textContent(), /Noch dünn belegt.*Mitternachts-Grill.*Es fehlt noch eine Bewertung/s);
  await s.getByRole('radio', { name: 'Yufka' }).check(); assert.deepEqual(await oben(), ['Goldener Spieß', 'Drehmoment']);
  assert.ok(await s.getByRole('radio', { name: 'Yufka' }).evaluate(e => e === document.activeElement || document.activeElement === document.body));
  await s.getByLabel('Vegetarisch').check(); await s.getByText('Für „vegetarisch, Yufka“ hat noch kein Laden zwei Bewerter.').waitFor();
  await s.getByRole('button', { name: 'Filter zurücksetzen' }).click(); assert.equal((await oben()).length, 4); assert.ok(await s.getByRole('radio', { name: 'Alle' }).isChecked());
});
test('keine Skriptfehler', () => assert.deepEqual(t.fehler, []));
