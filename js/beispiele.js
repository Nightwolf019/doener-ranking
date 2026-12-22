import { KATEGORIEN } from './logik.js';

const PERSONEN = [['p-demo-mia', 'Mia', '🦊'], ['p-demo-can', 'Can', '🐻'], ['p-demo-leo', 'Leo', '🐸']];
const LAEDEN = [
  ['demo-1', 'Goldener Spieß', 'Altstadt'], ['demo-2', 'Kebap Kosmos', 'Bahnhof'], ['demo-3', 'Zum scharfen Eck', 'Südviertel'],
  ['demo-4', 'Drehmoment', 'Uni'], ['demo-5', 'Mitternachts-Grill', 'Hafen'],
];
// Reihenfolge der Werte wie in KATEGORIEN
const BEWERTUNGEN = [
  ['demo-1', 0, [9, 10, 9, 8, 7, 9, 10, 9, 10], 7.5, '2026-12-12', 'Das Brot! DAS BROT!'],
  ['demo-1', 1, [9, 9, 10, 8, 8, 8, 10, 8, 10], 7.5, '2026-12-12', 'Hat mich „mein König“ genannt.'],
  ['demo-2', 0, [8, 8, 9, 7, 9, 7, 8, 7, 8], 6.5, '2026-12-05', ''],
  ['demo-2', 2, [7, 9, 8, 8, 9, 8, 7, 8, 9], 6, '2026-12-06', 'Soße mit Geheimrezept.'],
  ['demo-3', 1, [7, 8, 9, 6, 7, 6, 9, 4, 7], 7, '2026-11-28', '„Bisschen scharf“ war gelogen.'],
  ['demo-4', 2, [6, 7, 6, 7, 8, 7, 5, 7, 6], 5.5, '2026-11-20', 'Solide für zwischen zwei Vorlesungen.'],
  ['demo-5', 0, [4, 5, 7, 3, 6, 5, 8, 2, 4], 6, '2026-11-15', 'Um 3 Uhr nachts eine 10.'],
];

export const beispiele = () => ({
  personen: PERSONEN.map(([id, name, avatar]) => ({ id, name, avatar })),
  laeden: LAEDEN.map(([id, name, ort], i) => ({ id, name, ort, von: 'p-demo-mia', erstellt: i })),
  bewertungen: BEWERTUNGEN.map(([ladenId, p, w, preis, datum, kommentar], i) => ({
    id: 'demo-b' + i, ladenId, personId: PERSONEN[p][0], gericht: ['Döner', 'Dürüm', 'Döner', 'Dönerbox', 'Döner', 'Dürüm', 'Dönerteller'][i], werte: Object.fromEntries(KATEGORIEN.map((k, j) => [k.id, w[j]])), preis, datum, kommentar, erstellt: i,
  })),
});
