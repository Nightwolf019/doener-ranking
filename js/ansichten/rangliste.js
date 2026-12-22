import { rangliste, esc, zahl, euro } from '../logik.js';
import { spiessSvg } from '../grafik/spiess.js';
import { ruhig } from '../grafik/konfetti.js';

const anzahlText = n => n === 1 ? '1 Bewertung' : n + ' Bewertungen';
const zusatz = e => [e.laden.ort, anzahlText(e.anzahl), e.preis !== null && 'Ø ' + euro(e.preis)].filter(Boolean).map(esc).join(' · ');

const podest = e => `<a class="podest platz-${e.platz}" href="#/laden/${encodeURIComponent(e.laden.id)}" data-laden="${esc(e.laden.id)}" data-platz="${e.platz}">
  ${spiessSvg(e.note)}<span class="sockel"><b class="platz">${e.platz}</b><strong class="note">${zahl(e.note)}</strong></span>
  <span class="laden-name">${esc(e.laden.name)}</span>${e.preis !== null ? `<small>Ø ${euro(e.preis)}</small>` : ''}</a>`;
const zeile = e => `<li><a class="zeile" href="#/${e.platz ? 'laden' : 'bewerten'}/${encodeURIComponent(e.laden.id)}" data-laden="${esc(e.laden.id)}" ${e.platz ? `data-platz="${e.platz}"` : ''}>
  <b class="platz">${e.platz ?? '–'}</b><span class="zeile-text"><span class="laden-name">${esc(e.laden.name)}</span><small>${zusatz(e)}</small>
  ${e.platz ? `<span class="balken"><i style="width:${e.note * 10}%"></i></span>` : '<em>Noch keine Note. Jetzt bewerten</em>'}</span>
  ${e.platz ? `<strong class="note">${zahl(e.note)}</strong>` : ''}</a></li>`;

export function zeigeRangliste(ziel, k) {
  let zuletzt = '';
  function malen() {
    const liste = rangliste(k.daten.laeden, k.daten.bewertungen), ich = k.ich;
    const oben = liste.filter(e => e.platz && e.platz <= 3), rest = liste.slice(oben.length);
    const html = `<header class="kopf"><h1>Rangliste</h1><a class="ich" href="#/ich" aria-label="${esc(ich.name)}, Person wechseln"><span class="avatar">${esc(ich.avatar)}</span></a></header>`
      + (liste.length ? '' : '<section class="karte leer"><h2>Noch kein Laden</h2><p>Der erste Döner macht den Anfang.</p><a class="knopf" href="#/bewerten">Ersten Laden bewerten</a></section>')
      + (oben.length ? `<section class="buehne podium" aria-label="Die besten drei"><div class="glut"></div>${oben.map(podest).join('')}</section>` : '')
      + (rest.length ? `<ol class="liste">${rest.map(zeile).join('')}</ol>` : '');
    if (html.replace(/spiess\d+/g, '') === zuletzt) return; // nichts Sichtbares geändert: Spieße weiterdrehen lassen
    zuletzt = html.replace(/spiess\d+/g, '');
    const orte = () => new Map([...ziel.querySelectorAll('[data-laden]')].map(e => [e.dataset.laden, [e, e.getBoundingClientRect()]]));
    const vorher = orte();
    ziel.innerHTML = html;
    if (ruhig()) return;
    // FLIP: jeder Eintrag startet an seinem alten Ort und gleitet an den neuen.
    for (const [id, [e, neu]] of orte()) {
      const alt = vorher.get(id)?.[1];
      if (alt && (alt.x !== neu.x || alt.y !== neu.y)) {
        e.style.zIndex = 1;
        e.animate([{ transform: `translate(${alt.x - neu.x}px,${alt.y - neu.y}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,1.35,.5,1)' }).finished.then(() => { e.style.zIndex = ''; }, () => {});
      } else if (!alt) {
        const i = [...ziel.querySelectorAll('[data-laden]')].indexOf(e);
        e.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: i * 60, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' });
      }
    }
  }
  malen();
  return { update: malen };
}
