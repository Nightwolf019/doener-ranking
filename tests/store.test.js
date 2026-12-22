import test from 'node:test';
import assert from 'node:assert/strict';
import { storeLokal } from '../js/store-lokal.js';

function speicher() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}
const bew = id => ({ id, ladenId: 'l', personId: 'p', werte: {}, preis: null, datum: '2026-12-22', kommentar: '', erstellt: 1 });

test('Vorschau startet mit Beispieldaten', () => {
  let d; storeLokal(speicher()).abonnieren(x => d = x);
  assert.ok(d.laeden.length >= 3 && d.bewertungen.length && d.personen.length);
  for (const b of d.bewertungen) assert.ok(d.laeden.some(l => l.id === b.ladenId) && d.personen.some(p => p.id === b.personId));
});
test('zwei Fenster speichern abwechselnd: beide Bewertungen bleiben', () => {
  const s = speicher(), a = storeLokal(s), b = storeLokal(s);
  a.bewertungSpeichern(bew('n1')); b.bewertungSpeichern(bew('n2'));
  let d; storeLokal(s).abonnieren(x => d = x);
  assert.deepEqual(d.bewertungen.filter(x => x.id.startsWith('n')).map(x => x.id).sort(), ['n1', 'n2']);
});
test('speichern meldet sich sofort, gleiche id ersetzt, löschen entfernt', () => {
  const st = storeLokal(speicher()); let d; const stop = st.abonnieren(x => d = x);
  const vorher = d.bewertungen.length;
  st.bewertungSpeichern(bew('n')); st.bewertungSpeichern({ ...bew('n'), kommentar: 'neu' });
  assert.equal(d.bewertungen.length, vorher + 1);
  assert.equal(d.bewertungen.find(x => x.id === 'n').kommentar, 'neu');
  st.bewertungLoeschen('n'); assert.equal(d.bewertungen.length, vorher);
  stop(); st.ladenSpeichern({ id: 'q', name: 'Q' }); assert.ok(!d.laeden.some(l => l.id === 'q'));
});
