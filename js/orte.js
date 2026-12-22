// Ladensuche über Photon (OpenStreetMap): kostenlos, ohne Schlüssel und ohne Konto.
const DIENST = 'https://photon.komoot.io/api/';
const LOKALE = ['amenity:fast_food', 'amenity:restaurant', 'amenity:cafe'];

export function suchUrl(text, nahe) {
  const p = new URLSearchParams({ q: text, lang: 'de', limit: '6' });
  LOKALE.forEach(l => p.append('osm_tag', l));
  if (nahe) { p.set('lat', nahe.lat); p.set('lon', nahe.lon); p.set('location_bias_scale', '0.2'); }
  return DIENST + '?' + p;
}
export function ortsvorschlag({ properties: p, geometry }) {
  if (!p?.name) return null;
  const strasse = [p.street, p.street && p.housenumber].filter(Boolean).join(' '), stadt = [p.postcode, p.city ?? p.district ?? p.locality].filter(Boolean).join(' ');
  const [lon, lat] = geometry.coordinates;
  return { name: p.name.slice(0, 60), ort: [strasse, stadt].filter(Boolean).join(', ').slice(0, 120), lat, lon };
}
export async function sucheOrte(text, nahe, signal) {
  const antwort = await fetch(suchUrl(text, nahe), { signal, referrerPolicy: 'no-referrer' });
  if (!antwort.ok) throw new Error('HTTP ' + antwort.status);
  return (await antwort.json()).features.map(ortsvorschlag).filter(Boolean);
}
const klein = s => s.trim().toLocaleLowerCase('de');
export const eigeneTreffer = (laeden, text) => laeden.filter(l => klein(l.name).includes(klein(text))).slice(0, 3);
export const kartenLink = l => 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: [l.name, l.ort].filter(Boolean).join(', ') });
