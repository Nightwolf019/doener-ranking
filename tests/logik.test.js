import test from 'node:test';
import assert from 'node:assert/strict';
import { KATEGORIEN, note, rangliste, profile, memberId, esc, zahl, euro, datumText, preisLesen, radZiel } from '../js/logik.js';

const alle = (n, extra = {}) => ({ ...Object.fromEntries(KATEGORIEN.map(k => [k.id, n])), ...extra });
const b = (ladenId, n, personId = 'a', preis = null) => ({ id: ladenId + personId + n, ladenId, personId, werte: alle(n), preis });

test('neun Kategorien mit Service, ohne Klecker', () => {
  assert.deepEqual(KATEGORIEN.map(k => k.id), ['brot', 'fleisch', 'sosse', 'salat', 'preis', 'service', 'aura', 'nachbeben', 'wieder']);
});
test('Fleisch zählt doppelt', () => {
  assert.equal(note(alle(5)), 5);
  assert.equal(note(alle(1, { fleisch: 10 })), 2.8);
});
test('Rangliste: Schnitt, Durchschnittspreis, Laden ohne Bewertung hinten ohne Note', () => {
  const r = rangliste([{ id: 'x', name: 'X' }, { id: 'l', name: 'Leer' }, { id: 'y', name: 'Y' }],
    [b('x', 4, 'a', 7), b('x', 8, 'b', 8), b('x', 6, 'c'), b('y', 9)]);
  assert.deepEqual(r.map(e => [e.laden.id, e.note, e.anzahl, e.preis, e.platz]),
    [['y', 9, 1, null, 1], ['x', 6, 3, 7.5, 2], ['l', null, 0, null, null]]);
});
test('Gleichstand: mehr Bewertungen, dann Name', () => {
  const r = rangliste([{ id: 'z', name: 'Zeki' }, { id: 'a', name: 'Äthem' }, { id: 'v', name: 'Viele' }],
    [b('z', 7), b('a', 7), b('v', 7), b('v', 7, 'b')]);
  assert.deepEqual(r.map(e => e.laden.id), ['v', 'a', 'z']);
});
test('Bewertung zu gelöschtem Laden stört nicht', () => assert.deepEqual(rangliste([], [b('weg', 5)]), []));
test('Profil je Person mittelt ihre Besuche', () => {
  const p = profile([b('x', 4), b('x', 8), b('x', 10, 'b')]);
  assert.deepEqual(p.map(e => [e.personId, e.werte.brot]), [['a', 6], ['b', 10]]);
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
