import test from 'node:test';
import assert from 'node:assert/strict';
import { KATEGORIEN, note, rangliste, profile, memberId, esc, zahl, euro, datumText, preisLesen, radZiel, form, istVeggie, katName, mittel } from '../js/logik.js';

const alle = (n, extra = {}) => ({ ...Object.fromEntries(KATEGORIEN.map(k => [k.id, n])), ...extra });
const b = (ladenId, n, personId = 'a', preis = null, extra = {}) => ({ id: ladenId + personId + n, ladenId, personId, werte: alle(n), preis, gericht: 'Döner', datum: '2026-12-01', erstellt: 1, ...extra });

test('neun Kategorien mit Service, ohne Klecker', () => {
  assert.deepEqual(KATEGORIEN.map(k => k.id), ['brot', 'fleisch', 'sosse', 'salat', 'preis', 'service', 'aura', 'nachbeben', 'wieder']);
});
test('Fleisch zählt doppelt', () => {
  assert.equal(note(alle(5)), 5);
  assert.equal(note(alle(1, { fleisch: 10 })), 2.8);
});
test('Weggelassenes zählt nicht mit', () => {
  assert.equal(note(alle(8, { sosse: null, salat: null })), 8);
  assert.equal(note(alle(1, { fleisch: 10, sosse: null })), (20 + 7) / 9);
});
test('Rangliste: Schnitt über Personen, Durchschnittspreis, dünn Belegtes hinten ohne Note', () => {
  const r = rangliste([{ id: 'x', name: 'X' }, { id: 'l', name: 'Leer' }, { id: 'd', name: 'Dünn' }, { id: 'y', name: 'Y' }],
    [b('x', 4, 'a', 7), b('x', 8, 'b', 8), b('x', 6, 'c'), b('y', 9), b('y', 9, 'b'), b('d', 10)]);
  assert.deepEqual(r.map(e => [e.laden.id, e.note, e.anzahl, e.preis, e.platz]),
    [['y', 9, 2, null, 1], ['x', 6, 3, 7.5, 2], ['d', null, 1, null, null], ['l', null, 0, null, null]]);
});
test('je Person zählt der letzte Besuch, am selben Tag der später gespeicherte', () => {
  const x = [{ id: 'x', name: 'X' }];
  const besuche = [b('x', 10, 'a', null, { datum: '2026-12-05' }), b('x', 2, 'a', null, { datum: '2026-11-01', erstellt: 9 }), b('x', 6, 'b', null, { erstellt: 5 }), b('x', 1, 'b', null, { erstellt: 4 })];
  assert.equal(rangliste(x, besuche)[0].note, 8);
  assert.equal(rangliste(x, [b('x', 5), b('x', 7, 'a', null, { datum: '2026-12-09' })])[0].note, null); // zweimal dieselbe Person reicht nicht
});
test('Filter nach Sorte nimmt den letzten passenden Besuch, die Grenze gilt auch gefiltert', () => {
  const x = [{ id: 'x', name: 'X' }], neu = { gericht: 'Yufka', datum: '2026-12-09' };
  const besuche = [b('x', 4), b('x', 10, 'a', null, neu), b('x', 6, 'b'), b('x', 8, 'c', null, { gericht: 'Dürüm', veggie: true })];
  assert.equal(rangliste(x, besuche)[0].note, 8);
  assert.equal(rangliste(x, besuche, { form: 'doener' })[0].note, 5);
  assert.equal(rangliste(x, besuche, { form: 'yufka' })[0].note, 9);
  assert.deepEqual([rangliste(x, besuche, { form: 'yufka', veggie: true })[0].note, rangliste(x, besuche, { veggie: true })[0].anzahl], [null, 1]);
});
test('Sorte: alte Einträge ohne Angabe, Falafel ist vegetarisch, Namen der Kategorien', () => {
  assert.deepEqual([form({ gericht: 'Dürüm' }), form({ gericht: 'Pide' }), form({})], ['yufka', 'anderes', 'anderes']);
  assert.deepEqual([istVeggie({ gericht: 'Döner' }), istVeggie({ gericht: 'Falafel' }), istVeggie({ gericht: 'Döner', veggie: true })], [false, true, true]);
  const name = (id, s) => katName(KATEGORIEN.find(k => k.id === id), s);
  assert.deepEqual([name('brot', { form: 'yufka' }), name('fleisch', { veggie: true }), name('brot', { form: 'doener' })], ['Teig', 'Veggie-Füllung', 'Brot']);
});
test('Gleichstand: mehr Bewerter, dann Name', () => {
  const zwei = id => [b(id, 7), b(id, 7, 'b')];
  const r = rangliste([{ id: 'z', name: 'Zeki' }, { id: 'a', name: 'Äthem' }, { id: 'v', name: 'Viele' }], [...zwei('z'), ...zwei('a'), ...zwei('v'), b('v', 7, 'c')]);
  assert.deepEqual(r.map(e => e.laden.id), ['v', 'a', 'z']);
});
test('Bewertung zu gelöschtem Laden stört nicht', () => assert.deepEqual(rangliste([], [b('weg', 5)]), []));
test('Profil und Mittel nehmen dieselben Bewertungen wie die Note', () => {
  const l = [b('x', 4), b('x', 8, 'a', null, { datum: '2026-12-05' }), b('x', 10, 'b')];
  assert.deepEqual(profile(l).map(e => [e.personId, e.werte.brot]), [['a', 8], ['b', 10]]);
  assert.equal(mittel([{ werte: { sosse: null } }, { werte: { sosse: 6 } }], 'sosse'), 6);
  assert.equal(mittel([{ werte: { sosse: null } }], 'sosse'), null);
});
test('memberId vereinheitlicht Namen und ist ein gültiger Schlüssel', () => {
  assert.equal(memberId(' Öz '), memberId('öz'));
  assert.notEqual(memberId('Öz'), memberId('Oz'));
  assert.ok(!memberId('a/b').includes('/'));
  assert.notEqual(memberId('..'), '..');
});
test('Ausgabe', () => {
  assert.equal(zahl(8.44), '8,4'); assert.equal(zahl(10), '10,0');
  assert.equal(euro(7.5), '7,50 €');
  assert.equal(datumText('2026-12-22'), '22.12.2026');
  assert.equal(esc('<b>"&\''), '&lt;b&gt;&quot;&amp;&#39;');
});
test('Preisfeld', () => {
  for (const t of ['7,50', '7.50', ' 7,5 € ', '7,5']) assert.equal(preisLesen(t), 7.5, t);
  assert.equal(preisLesen('  '), null);
  for (const t of ['abc', '0', '-3', '101', '7,555', '1.000,00']) assert.ok(Number.isNaN(preisLesen(t)), t);
});
test('Dönerrad: Zeiger oben trifft genau den gewählten Laden', () => {
  for (const n of [1, 2, 3, 7, 12]) for (const z of [0, 0.31, 0.5, 0.999]) {
    const { index, winkel } = radZiel(n, () => z);
    assert.ok(index >= 0 && index < n);
    const unterZeiger = (((-winkel) % 360) + 360) % 360;
    assert.equal(Math.floor(unterZeiger / (360 / n)), index);
  }
  assert.equal(radZiel(0), null);
});
