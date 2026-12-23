import { radZiel, esc } from '../logik.js';
import { ruhig, konfetti } from '../grafik/konfetti.js';

const FARBEN = [['#d9321a', '#fff'], ['#ffc83d', '#2b1030'], ['#7b2d8b', '#fff'], ['#58a83f', '#12210c'], ['#a9602c', '#fff'], ['#fff3dc', '#2b1030']];
const xy = (grad, r) => { const w = (grad - 90) * Math.PI / 180; return `${(200 + Math.cos(w) * r).toFixed(2)} ${(200 + Math.sin(w) * r).toFixed(2)}`; };
const BREITE = 112; // Text endet bei Radius 157 (unter der Zeigerspitze) und darf bis Radius 44 an die Nabe reichen
const kurz = s => s.length > 15 ? s.slice(0, 14) + '…' : s;
/** Ab 13 Zeichen zwei Zeilen: am Leerzeichen oder nach dem Bindestrich, möglichst nah an der Mitte. */
function zeilen(name, teilen) {
  if (teilen && name.length >= 13) {
    const paare = [...name.matchAll(/\s+|-/g)].map(m => [name.slice(0, m.index + (m[0] === '-' ? 1 : 0)), name.slice(m.index + m[0].length)])
      .filter(([a, b]) => a && b).sort((x, y) => Math.abs(x[0].length - x[1].length) - Math.abs(y[0].length - y[1].length));
    if (paare.length) return paare[0].map(kurz);
  }
  return [kurz(name)];
}
function radText(name, teilen) {
  const z = zeilen(name.trim(), teilen);
  return z.length === 1 ? ` dy=".35em">${esc(z[0])}` : `>${z.map((s, i) => `<tspan x="357" dy="${i ? '1.1em' : '-.2em'}">${esc(s)}</tspan>`).join('')}`;
}
/** Passt eine Zeile nicht zwischen Nabe und Rand, wird nur dieser Name kleiner. */
function einpassen(svg) {
  for (const t of svg.querySelectorAll('text')) {
    const breite = Math.max(...(t.children.length ? [...t.children] : [t]).map(z => z.getComputedTextLength()));
    if (breite > BREITE) t.setAttribute('font-size', (t.getAttribute('font-size') * BREITE / breite).toFixed(2));
  }
}

function radSvg(laeden) {
  const n = laeden.length, b = 360 / n, schrift = Math.max(8, Math.min(14.5, 190 / n + 6));
  return `<svg class="rad" viewBox="0 0 400 400" aria-hidden="true"><g class="rad-dreh"><circle cx="200" cy="200" r="197" fill="#2b1030"/>${laeden.map((l, i) => {
    const [f, t] = FARBEN[i === n - 1 && i % 6 === 0 && i ? 2 : i % 6];
    const feld = n === 1 ? `<circle cx="200" cy="200" r="188" fill="${f}" data-feld="${esc(l.name)}"/>` : `<path d="M200 200L${xy(i * b, 188)}A188 188 0 ${b > 180 ? 1 : 0} 1 ${xy((i + 1) * b, 188)}Z" fill="${f}" data-feld="${esc(l.name)}"/>`;
    return feld + `<text transform="rotate(${(i + .5) * b - 90} 200 200)" x="357" y="200" text-anchor="end" fill="${t}" font-size="${schrift}"${radText(l.name, n < 10)}</text>`;
  }).join('')}<circle cx="200" cy="200" r="34" fill="#fff"/><circle cx="200" cy="200" r="25" fill="#e23a22"/><circle cx="200" cy="200" r="18" fill="#f4694f"/><path d="M200 184V216M186 192 214 208M214 192 186 208" stroke="#e23a22" stroke-width="5"/></g>
  <path d="M182 2H218L200 40Z" fill="#fff" stroke="#2b1030" stroke-width="4" stroke-linejoin="round"/></svg>`;
}

export function zeigeRad(ziel, k) {
  let laeden, stand = '', dreht = false, winkel = 0;
  function malen() {
    if (dreht || ziel.querySelector('.rad-ergebnis:not([hidden])')) return; // Ergebnis stehen lassen, neue Läden kommen beim nächsten Dreh
    const neu = [...k.daten.laeden].sort((a, b) => a.name.localeCompare(b.name, 'de')), schluessel = JSON.stringify(neu.map(l => [l.id, l.name]));
    if (schluessel === stand) return;
    laeden = neu; stand = schluessel; winkel = 0;
    ziel.innerHTML = '<header class="kopf"><h1>Dönerrad</h1></header>' + (laeden.length
      ? `<p class="unterzeile">Keiner kann sich entscheiden? Der Spieß entscheidet.</p><div class="rad-platz">${radSvg(laeden)}</div><button class="knopf knopf-gross" id="drehen">Drehen</button><p class="rad-ergebnis karte" role="status" hidden></p>`
      : '<section class="karte leer"><h2>Das Rad ist noch leer</h2><p>Bewertet erst einen Laden, dann könnt ihr drehen.</p><a class="knopf" href="#/bewerten">Laden bewerten</a></section>');
    ziel.querySelector('#drehen')?.addEventListener('click', drehen);
    const svg = ziel.querySelector('.rad');
    if (svg) { einpassen(svg); document.fonts.ready.then(() => einpassen(svg)); } // nochmal, falls die Schrift erst jetzt da ist
  }
  async function drehen() {
    if (dreht) return;
    const vorher = ziel.querySelector('.rad-ergebnis'); vorher.hidden = true; malen();
    if (!laeden.length) return;
    dreht = true;
    const knopf = ziel.querySelector('#drehen'), ergebnis = ziel.querySelector('.rad-ergebnis'), scheibe = ziel.querySelector('.rad-dreh');
    knopf.disabled = true; ergebnis.hidden = true;
    const ziel_ = radZiel(laeden.length), von = winkel % 360;
    winkel = ziel_.winkel;
    scheibe.style.transform = `rotate(${winkel}deg)`;
    if (!ruhig()) await scheibe.animate([{ transform: `rotate(${von}deg)` }, { transform: `rotate(${winkel}deg)` }], { duration: 4800, easing: 'cubic-bezier(.12,.75,.08,1)' }).finished.catch(() => {});
    dreht = false;
    if (!knopf.isConnected) return;
    const l = laeden[ziel_.index];
    ergebnis.innerHTML = `Heute geht’s zu <strong>${esc(l.name)}</strong> <a href="#/laden/${encodeURIComponent(l.id)}">Ansehen</a>`;
    ergebnis.hidden = false; knopf.disabled = false; konfetti(ergebnis);
  }
  malen();
  return { update: malen };
}
