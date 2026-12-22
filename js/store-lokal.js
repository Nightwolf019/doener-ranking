import { beispiele } from './beispiele.js';

const SCHLUESSEL = 'doener-vorschau-v1';

export function storeLokal(speicher, fenster) {
  const hoerer = new Set();
  function lesen() {
    try { const d = JSON.parse(speicher.getItem(SCHLUESSEL)); if (d?.laeden) return d; } catch { /* unlesbar: neu anfangen */ }
    return beispiele();
  }
  const melden = () => hoerer.forEach(cb => cb(lesen()));
  function aendern(sammlung, id, objekt) {
    const d = lesen(); // immer frisch lesen, damit ein zweites Fenster nichts verliert
    const i = d[sammlung].findIndex(e => e.id === id);
    if (!objekt) d[sammlung] = d[sammlung].filter(e => e.id !== id);
    else if (i >= 0) d[sammlung][i] = objekt;
    else d[sammlung].push(objekt);
    speicher.setItem(SCHLUESSEL, JSON.stringify(d));
    melden();
  }
  fenster?.addEventListener('storage', e => { if (e.key === SCHLUESSEL) melden(); });

  return {
    modus: 'vorschau',
    angemeldet: async () => true,
    anmelden: async () => {},
    onFehler() {},
    onAbgemeldet() {},
    abonnieren(cb) { hoerer.add(cb); cb(lesen()); return () => hoerer.delete(cb); },
    personSpeichern: p => aendern('personen', p.id, p),
    personLoeschen: id => aendern('personen', id, null),
    ladenSpeichern: l => aendern('laeden', l.id, l),
    ladenLoeschen: id => aendern('laeden', id, null),
    bewertungSpeichern: b => aendern('bewertungen', b.id, b),
    bewertungLoeschen: id => aendern('bewertungen', id, null),
  };
}
