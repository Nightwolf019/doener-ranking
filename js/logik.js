// Reine Rechenlogik: keine DOM- und keine Netzzugriffe.

export const KATEGORIEN = [
  { id: 'brot', name: 'Brot', gewicht: 1, stufen: ['Pappe', 'Geht so', 'Solide', 'Knusprig', 'Ofengott'] },
  { id: 'fleisch', name: 'Fleisch', gewicht: 2, stufen: ['Schuhsohle', 'Trocken', 'Ordentlich', 'Saftig', 'Vom Himmel gesäbelt'], stufenVeggie: ['Staubtrocken', 'Fad', 'Ordentlich', 'Würzig', 'Besser als Fleisch'] },
  { id: 'sosse', name: 'Soße', gewicht: 1, stufen: ['Wüste', 'Zaghaft', 'Rund', 'Cremig', 'Zum Baden'] },
  { id: 'salat', name: 'Salat', gewicht: 1, stufen: ['Welk', 'Müde', 'Frisch', 'Knackig', 'Direkt vom Feld'] },
  { id: 'preis', name: 'Preis-Leistung', gewicht: 1, stufen: ['Raubüberfall', 'Happig', 'Fair', 'Günstig', 'Geschenkt'] },
  { id: 'service', name: 'Service', gewicht: 1, stufen: ['Ignoriert', 'Zäh', 'Freundlich', 'Flott', 'Wie bei Oma'] },
  { id: 'aura', name: 'Dönermann-Aura', gewicht: 1, stufen: ['NPC', 'Schüchtern', 'Sympathisch', 'Legende', '„Chef, mit alles?“'] },
  { id: 'nachbeben', name: 'Nachbeben', gewicht: 1, stufen: ['Notfall', 'Rumort', 'Ruhig', 'Zufrieden', 'Pures Glück'] },
  { id: 'wieder', name: 'Wiederkommen-Drang', gewicht: 1, stufen: ['Nie wieder', 'Nur im Notfall', 'Gern mal', 'Bald', 'Schon in der Schlange'] },
];
export const GERICHTE = ['Döner', 'Yufka', 'Dönerbox', 'Dönerteller', 'Lahmacun', 'Falafel', 'Pide'];
/** Diese Zutaten kann man weglassen; der Wert ist dann null und zählt nicht mit. */
export const WEGLASSBAR = ['sosse', 'salat'];
export const MIN_BEWERTER = 2;

export const stufe = (kategorie, wert, veggie = false) => (veggie && kategorie.stufenVeggie || kategorie.stufen)[Math.ceil(wert / 2) - 1];
export const note = werte => {
  const zaehlt = KATEGORIEN.filter(k => werte[k.id] != null);
  return zaehlt.reduce((s, k) => s + werte[k.id] * k.gewicht, 0) / zaehlt.reduce((s, k) => s + k.gewicht, 0);
};

/** Dürüm steckt in einer Yufka und zählt deshalb dazu. */
export const form = b => ['Yufka', 'Dürüm'].includes(b.gericht) ? 'yufka' : b.gericht === 'Döner' ? 'doener' : 'anderes';
export const istVeggie = b => b.veggie ?? b.gericht === 'Falafel';
export const sorteText = b => [b.gericht, istVeggie(b) && b.gericht !== 'Falafel' && 'vegetarisch'].filter(Boolean).join(', ');
/** Wie eine Kategorie bei dieser Sorte heißt. */
export const katName = (k, sorte) => k.id === 'brot' && sorte.form === 'yufka' ? 'Teig' : k.id === 'fleisch' && sorte.veggie ? 'Veggie-Füllung' : k.name;
export const passt = (b, filter = {}) => (!filter.form || form(b) === filter.form) && (!filter.veggie || istVeggie(b));

/** Je Person zählt nur der letzte Besuch; am selben Tag die später gespeicherte Bewertung. */
export function zaehlende(bewertungen) {
  const letzte = new Map();
  for (const b of bewertungen) {
    const da = letzte.get(b.personId);
    if (!da || b.datum > da.datum || (b.datum === da.datum && b.erstellt >= da.erstellt)) letzte.set(b.personId, b);
  }
  return [...letzte.values()];
}

const schnitt = zahlen => zahlen.length ? zahlen.reduce((a, b) => a + b, 0) / zahlen.length : null;
const gerundet = n => Math.round(n * 1e6) / 1e6; // gleicht Fließkommareste beim Vergleich aus

/** Unter MIN_BEWERTER Personen bleibt `note` null und der Laden ohne Platz („dünn belegt“). `anzahl` = Bewerter. */
export function rangliste(laeden, bewertungen, filter) {
  const liste = laeden.map(laden => {
    const alle = bewertungen.filter(b => b.ladenId === laden.id && passt(b, filter)), zaehlt = zaehlende(alle);
    return { laden, note: zaehlt.length < MIN_BEWERTER ? null : gerundet(schnitt(zaehlt.map(b => note(b.werte)))), anzahl: zaehlt.length, preis: schnitt(alle.map(b => b.preis).filter(p => p != null)), platz: null };
  });
  liste.sort((a, b) => (b.note ?? -1) - (a.note ?? -1) || b.anzahl - a.anzahl || a.laden.name.localeCompare(b.laden.name, 'de'));
  liste.forEach((e, i) => { if (e.note !== null) e.platz = i + 1; });
  return liste;
}

export const mittel = (bewertungen, katId) => schnitt(bewertungen.map(b => b.werte[katId]).filter(w => w != null));
/** Werte je Person, aus denselben Bewertungen wie die Ladennote. */
export const profile = bewertungen => zaehlende(bewertungen).map(b => ({ personId: b.personId, werte: b.werte }));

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
