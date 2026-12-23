import { KATEGORIEN, esc } from '../logik.js';
const KURZ = { preis: 'Preis', wieder: 'Drang' };
const M = 170, R = 112;
const punkt = (i, wert, r = R) => { const w = (i / KATEGORIEN.length) * 2 * Math.PI - Math.PI / 2; return [M + Math.cos(w) * r * wert / 10, M + Math.sin(w) * r * wert / 10].map(n => n.toFixed(1)); };
const vieleck = wert => KATEGORIEN.map((k, i) => [i, typeof wert === 'number' ? wert : wert[k.id]]).filter(([, w]) => w != null).map(([i, w]) => punkt(i, w).join(',')).join(' ');

/** profile: [{personId, werte, name, farbe}] */
export function netzSvg(profile) {
  const gitter = [2, 4, 6, 8, 10].map(n => `<polygon class="netz-gitter" points="${vieleck(n)}"/>`).join('');
  const achsen = KATEGORIEN.map((k, i) => {
    const [x, y] = punkt(i, 10), [tx, ty] = punkt(i, 10, R + 19), dx = tx - M;
    return `<line class="netz-gitter" x1="${M}" y1="${M}" x2="${x}" y2="${y}"/><text x="${tx}" y="${ty}" dy=".35em" text-anchor="${Math.abs(dx) < 12 ? 'middle' : dx > 0 ? 'start' : 'end'}">${esc(KURZ[k.id] ?? k.name)}</text>`;
  }).join('');
  const flaechen = profile.map((p, n) => `<g class="netz-person strich-${n % 3}" data-person="${esc(p.personId)}" style="--farbe:${p.farbe}"><polygon class="netz-flaeche" points="${vieleck(p.werte)}"/>${KATEGORIEN.map((k, i) => { if (p.werte[k.id] == null) return ''; const [x, y] = punkt(i, p.werte[k.id]); return `<circle cx="${x}" cy="${y}" r="4"/>`; }).join('')}</g>`).join('');
  return `<svg class="netz${profile.length > 1 ? ' mehrere' : ''}" viewBox="-45 20 430 300" role="img" aria-label="Netzdiagramm der Bewertungen je Person. Die genauen Werte stehen in der Tabelle darunter.">${gitter}${achsen}${flaechen}</svg>`;
}
