// Reine Rechenlogik: keine DOM- und keine Netzzugriffe.

export const KATEGORIEN = [
  { id: 'brot', name: 'Brot', gewicht: 1, stufen: ['Pappe', 'Geht so', 'Solide', 'Knusprig', 'Ofengott'] },
  { id: 'fleisch', name: 'Fleisch', gewicht: 2, stufen: ['Schuhsohle', 'Trocken', 'Ordentlich', 'Saftig', 'Vom Himmel gesäbelt'] },
  { id: 'sosse', name: 'Soße', gewicht: 1, stufen: ['Wüste', 'Zaghaft', 'Rund', 'Cremig', 'Zum Baden'] },
  { id: 'salat', name: 'Salat', gewicht: 1, stufen: ['Welk', 'Müde', 'Frisch', 'Knackig', 'Direkt vom Feld'] },
  { id: 'preis', name: 'Preis-Leistung', gewicht: 1, stufen: ['Raubüberfall', 'Happig', 'Fair', 'Günstig', 'Geschenkt'] },
  { id: 'service', name: 'Service', gewicht: 1, stufen: ['Ignoriert', 'Zäh', 'Freundlich', 'Flott', 'Wie bei Oma'] },
  { id: 'aura', name: 'Dönermann-Aura', gewicht: 1, stufen: ['NPC', 'Schüchtern', 'Sympathisch', 'Legende', '„Chef, mit alles?“'] },
  { id: 'nachbeben', name: 'Nachbeben', gewicht: 1, stufen: ['Notfall', 'Rumort', 'Ruhig', 'Zufrieden', 'Pures Glück'] },
  { id: 'wieder', name: 'Wiederkommen-Drang', gewicht: 1, stufen: ['Nie wieder', 'Nur im Notfall', 'Gern mal', 'Bald', 'Schon in der Schlange'] },
];
export const GERICHTE = ['Döner', 'Dürüm', 'Dönerbox', 'Dönerteller', 'Lahmacun', 'Falafel', 'Pide'];
const GEWICHT = KATEGORIEN.reduce((s, k) => s + k.gewicht, 0);

export const stufe = (kategorie, wert) => kategorie.stufen[Math.ceil(wert / 2) - 1];
export const note = werte => KATEGORIEN.reduce((s, k) => s + werte[k.id] * k.gewicht, 0) / GEWICHT;

const schnitt = zahlen => zahlen.length ? zahlen.reduce((a, b) => a + b, 0) / zahlen.length : null;
const gerundet = n => Math.round(n * 1e6) / 1e6; // gleicht Fließkommareste beim Vergleich aus

export function rangliste(laeden, bewertungen) {
  const liste = laeden.map(laden => {
    const eigene = bewertungen.filter(b => b.ladenId === laden.id);
    const n = schnitt(eigene.map(b => note(b.werte)));
    return { laden, note: n === null ? null : gerundet(n), anzahl: eigene.length, preis: schnitt(eigene.map(b => b.preis).filter(p => p != null)), platz: null };
  });
  liste.sort((a, b) => (b.note ?? -1) - (a.note ?? -1) || b.anzahl - a.anzahl || a.laden.name.localeCompare(b.laden.name, 'de'));
  liste.forEach((e, i) => { if (e.note !== null) e.platz = i + 1; });
  return liste;
}

export function profile(bewertungen) {
  const jePerson = gruppieren(bewertungen);
  return [...jePerson].map(([personId, liste]) => ({
    personId, werte: Object.fromEntries(KATEGORIEN.map(k => [k.id, schnitt(liste.map(b => b.werte[k.id]))])),
  }));
}
function gruppieren(liste) {
  const m = new Map();
  for (const b of liste) m.set(b.personId, [...(m.get(b.personId) ?? []), b]);
  return m;
}

export const memberId = name => 'p-' + encodeURIComponent(name.trim().normalize('NFC').toLocaleLowerCase('de'));
export const neueId = () => crypto.randomUUID();

export const esc = text => String(text).replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
export const zahl = n => n.toFixed(1).replace('.', ',');
export const euro = n => n.toFixed(2).replace('.', ',') + ' €';
export const datumText = iso => iso.split('-').reverse().join('.');
export function heute() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

/** Leer ergibt null, unlesbar oder außerhalb von 0–100 € ergibt NaN. */
export function preisLesen(text) {
  const t = text.replace('€', '').trim();
  if (!t) return null;
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return NaN;
  const n = Number(t.replace(',', '.'));
  return n > 0 && n <= 100 ? n : NaN;
}

/** Feld i liegt im Uhrzeigersinn ab oben; nach Drehung um `winkel` steht der Zeiger (oben) auf Feld `index`. */
export function radZiel(anzahl, zufall = Math.random) {
  if (!anzahl) return null;
  const index = Math.min(anzahl - 1, Math.floor(zufall() * anzahl));
  const imFeld = 0.2 + zufall() * 0.6; // nie genau auf der Kante
  return { index, winkel: 360 * 6 - (index + imFeld) * (360 / anzahl) };
}
