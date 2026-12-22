import test, { before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { KATEGORIEN } from '../../js/logik.js';

let env, gruppe, fremd, niemand;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-regeln', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  gruppe = env.authenticatedContext('g', { email: 'gruppe@doener-ranking.example' }).firestore();
  fremd = env.authenticatedContext('f', { email: 'fremd@example.com' }).firestore();
  niemand = env.unauthenticatedContext().firestore();
});
after(() => env.cleanup());

const werte = Object.fromEntries(KATEGORIEN.map(k => [k.id, 7]));
const gut = { ladenId: 'l', personId: 'p', werte, preis: 7.5, datum: '2026-12-22', kommentar: 'Lecker', erstellt: 1 };
const laden = { name: 'Kebap', ort: '', von: 'p', erstellt: 1 };
const schreibe = (db, sammlung, daten) => setDoc(doc(db, sammlung, 'x'), daten);

test('nur das Gruppenkonto kommt hinein', async () => {
  for (const db of [niemand, fremd]) {
    await assertFails(getDoc(doc(db, 'laeden/x')));
    await assertFails(schreibe(db, 'laeden', laden));
    await assertFails(schreibe(db, 'bewertungen', gut));
    await assertFails(deleteDoc(doc(db, 'bewertungen/x')));
  }
  await assertSucceeds(schreibe(gruppe, 'laeden', laden));
  await assertSucceeds(schreibe(gruppe, 'personen', { name: 'Öz', avatar: '🥙' }));
  await assertSucceeds(schreibe(gruppe, 'bewertungen', gut));
  await assertSucceeds(schreibe(gruppe, 'bewertungen', { ...gut, preis: null }));
  await assertSucceeds(schreibe(gruppe, 'bewertungen', { ...gut, gericht: 'Yufka', veggie: true, werte: { ...werte, sosse: null, salat: null } }));
  await assertSucceeds(deleteDoc(doc(gruppe, 'personen/x')));
  await assertSucceeds(getDoc(doc(gruppe, 'bewertungen/x')));
  await assertSucceeds(deleteDoc(doc(gruppe, 'bewertungen/x')));
  await assertFails(schreibe(gruppe, 'anderes', { a: 1 }));
});
test('ungültige Daten werden abgelehnt', async () => {
  const ohneBrot = { ...werte }; delete ohneBrot.brot;
  for (const falsch of [
    { werte: { ...werte, brot: 11 } }, { werte: { ...werte, brot: 0 } }, { werte: { ...werte, brot: 5.5 } },
    { werte: { ...werte, extra: 5 } }, { werte: ohneBrot }, { werte: { ...werte, brot: null } }, { veggie: 'ja' }, { preis: -1 }, { preis: 101 }, { preis: '7' },
    { kommentar: 'x'.repeat(501) }, { datum: 'gestern' }, { zusatz: 1 }, { gericht: 'x'.repeat(41) }, { gericht: 5 },
  ]) await assertFails(schreibe(gruppe, 'bewertungen', { ...gut, ...falsch }));
  await assertFails(schreibe(gruppe, 'laeden', { ...laden, name: 'x'.repeat(61) }));
  await assertFails(schreibe(gruppe, 'laeden', { ...laden, name: '' }));
  await assertFails(schreibe(gruppe, 'laeden', { ...laden, lat: 91, lon: 0 }));
  await assertSucceeds(schreibe(gruppe, 'laeden', { ...laden, lat: 52.5, lon: 13.4 }));
  await assertSucceeds(schreibe(gruppe, 'laeden', { ...laden, lat: null, lon: null }));
  await assertSucceeds(schreibe(gruppe, 'bewertungen', { ...gut, gericht: 'Dürüm' }));
});
