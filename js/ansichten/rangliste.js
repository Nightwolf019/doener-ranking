import { rangliste, esc, zahl, euro, heute } from '../logik.js';
import { grill, HOEHE, HOECHSTENS } from '../grafik/grill.js';
import { ruhig } from '../grafik/konfetti.js';

const FORMEN = [['', 'Alle'], ['doener', 'Döner'], ['yufka', 'Yufka']], INTRO = 'doener-intro';
// Bleiben beim Wechsel zwischen den Ansichten erhalten, damit der Spieß dort weitermacht, wo er war.
const filter = { form: '', veggie: false };
let lagen = null, angehalten = false;

const bewerter = n => n === 1 ? '1 Bewerter' : n + ' Bewerter';
const zusatz = e => [e.laden.ort, bewerter(e.anzahl), e.preis !== null && 'Ø ' + euro(e.preis)].filter(Boolean).map(esc).join(' · ');
const zumLaden = e => `#/${e.anzahl ? 'laden' : 'bewerten'}/${encodeURIComponent(e.laden.id)}`;
const schicht = e => `<li><a class="schicht" href="${zumLaden(e)}" data-laden="${esc(e.laden.id)}" data-platz="${e.platz}" style="top:${(e.platz - 1) * HOEHE}px">
  <b class="platz">${e.platz}</b><span class="laden-name">${esc(e.laden.name)}</span><span class="werte"><strong class="note">${zahl(e.note)}</strong>${e.preis !== null ? `<small>Ø ${euro(e.preis)}</small>` : ''}</span></a></li>`;
const zeile = e => `<li><a class="zeile" href="${zumLaden(e)}" data-laden="${esc(e.laden.id)}" data-platz="${e.platz}">
  <b class="platz">${e.platz}</b><span class="zeile-text"><span class="laden-name">${esc(e.laden.name)}</span><small>${zusatz(e)}</small><span class="balken"><i style="width:${e.note * 10}%"></i></span></span><strong class="note">${zahl(e.note)}</strong></a></li>`;
const duenn = e => `<li><a class="zeile" href="${zumLaden(e)}" data-laden="${esc(e.laden.id)}"><span class="zeile-text"><span class="laden-name">${esc(e.laden.name)}</span>
  ${e.laden.ort ? `<small>${esc(e.laden.ort)}</small>` : ''}<em>${e.anzahl ? 'Es fehlt noch eine Bewertung' : 'Noch nicht bewertet'}</em></span></a></li>`;

function leerText(laeden, gefiltert) {
  if (!laeden) return '<h2>Noch nichts aufgespießt</h2><p>Der erste Döner macht den Anfang.</p><a class="knopf" href="#/bewerten">Ersten Döner bewerten</a>';
  if (gefiltert) {
    const was = [filter.veggie && 'vegetarisch', FORMEN.find(([f]) => f && f === filter.form)?.[1]].filter(Boolean).join(', ');
    return `<h2>Hier dreht sich nichts</h2><p>Für „${was}“ hat noch kein Laden zwei Bewerter.</p><button type="button" class="knopf" data-zurueck>Filter zurücksetzen</button>`;
  }
  return '<h2>Der Spieß wartet</h2><p>Sobald zwei Leute denselben Laden bewertet haben, hängt er hier.</p>';
}

export function zeigeRangliste(ziel, k) {
  const ich = k.ich;
  ziel.innerHTML = `<header class="kopf"><h1>Rangliste</h1><a class="ich" href="#/ich" aria-label="${esc(ich.name)}, Person wechseln"><span class="avatar">${esc(ich.avatar)}</span></a></header>
    <form class="filter" aria-label="Rangliste filtern"><fieldset class="gerichte"><legend class="nur-vorlesen">Sorte</legend>${FORMEN.map(([w, t]) => `<label><input type="radio" name="form" value="${w}" ${w === filter.form ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      <label class="veggie"><input type="checkbox" name="veggie" ${filter.veggie ? 'checked' : ''}><span>Vegetarisch</span></label></fieldset></form>
    <section class="buehne grill" aria-label="Die besten Läden auf dem Spieß"><ol class="schichten"></ol><div class="grill-leer" hidden></div>
      <button type="button" class="anhalten" aria-pressed="${angehalten}"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path class="halt" d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z"/><path class="los" d="M5 2.5 17 10 5 17.5z"/></svg><span class="nur-vorlesen">Spieß anhalten</span></button></section>
    <div class="rest"></div>`;
  const $ = s => ziel.querySelector(s), buehne = $('.grill'), schichten = $('.schichten'), leer = $('.grill-leer'), rest = $('.rest');
  const spiess = grill(buehne, { beiSchicht(id, dy, a) { const e = links.get(id); if (e) { e.style.transform = Math.abs(dy) < .3 ? '' : `translateY(${dy.toFixed(1)}px)`; e.style.opacity = a > .98 ? '' : a.toFixed(2); } } });
  let links = new Map(), zuletzt = '', erstes = true, weg = false;
  spiess.halte(angehalten);

  function malen() {
    const gefiltert = !!(filter.form || filter.veggie), liste = rangliste(k.daten.laeden, k.daten.bewertungen, filter);
    const plaetze = liste.filter(e => e.platz), oben = plaetze.slice(0, HOECHSTENS), mehr = plaetze.slice(HOECHSTENS), wenig = liste.filter(e => !e.platz && (!gefiltert || e.anzahl));
    const obenHtml = oben.map(schicht).join(''), leerHtml = oben.length ? '' : leerText(k.daten.laeden.length, gefiltert);
    const restHtml = (mehr.length ? `<ol class="liste" start="${HOECHSTENS + 1}">${mehr.map(zeile).join('')}</ol>` : '') + (wenig.length ? `<h2>Noch dünn belegt</h2><ul class="liste">${wenig.map(duenn).join('')}</ul>` : '');
    if (obenHtml + leerHtml + restHtml === zuletzt) return;
    zuletzt = obenHtml + leerHtml + restHtml;
    const fokus = document.activeElement?.closest?.('[data-laden]')?.dataset.laden, orte = () => new Map([...rest.querySelectorAll('[data-laden]')].map(e => [e.dataset.laden, [e, e.getBoundingClientRect()]]));
    const vorher = orte();
    buehne.style.setProperty('--n', Math.max(3, oben.length));
    schichten.innerHTML = obenHtml; leer.innerHTML = leerHtml; leer.hidden = !leerHtml; rest.innerHTML = restHtml;
    links = new Map([...schichten.querySelectorAll('[data-laden]')].map(e => [e.dataset.laden, e]));
    spiess.setze(oben.map(e => e.laden.id), erstes ? lagen : spiess.lagen());
    if (erstes && !lagen) introZeigen();
    lagen = spiess.lagen(); erstes = false;
    if (fokus && ziel.isConnected) ziel.querySelector(`[data-laden="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    if (ruhig()) return;
    // FLIP: Zeilen unter dem Spieß gleiten an ihren neuen Platz.
    for (const [id, [e, neu]] of orte()) {
      const alt = vorher.get(id)?.[1];
      if (alt && alt.y !== neu.y) e.animate([{ transform: `translateY(${alt.y - neu.y}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,1.2,.5,1)' });
    }
  }
  /** Das volle Intro einmal am Tag, sonst nur kurz. Jede Berührung überspringt es. */
  function introZeigen() {
    let lang = true;
    try { lang = localStorage.getItem(INTRO) !== heute(); localStorage.setItem(INTRO, heute()); } catch { /* ohne Speicher jedes Mal */ }
    const stopp = () => spiess.ueberspringen();
    for (const art of ['pointerdown', 'keydown', 'wheel']) addEventListener(art, stopp, { capture: true, passive: true });
    spiess.intro(lang).then(() => { for (const art of ['pointerdown', 'keydown', 'wheel']) removeEventListener(art, stopp, { capture: true }); });
  }

  const heben = e => spiess.hebe(e.type === 'pointerleave' || e.type === 'focusout' ? null : e.target.closest?.('.schicht')?.dataset.laden ?? null);
  schichten.addEventListener('pointerover', heben); schichten.addEventListener('pointerleave', heben);
  schichten.addEventListener('focusin', heben); schichten.addEventListener('focusout', heben);
  schichten.addEventListener('click', async e => {
    const a = e.target.closest('.schicht');
    if (!a || !e.detail || e.ctrlKey || e.metaKey || e.shiftKey || ruhig()) return; // Tastatur und neue Tabs: ohne Messer direkt hin
    e.preventDefault(); const ort = a.getAttribute('href');
    if (weg) return; weg = true;
    await spiess.schneide(a.dataset.laden); weg = false;
    if (ziel.isConnected && ziel.contains(buehne)) k.gehe(ort);
  });
  $('.filter').addEventListener('change', e => { const f = e.currentTarget.elements; filter.form = f.form.value; filter.veggie = f.veggie.checked; malen(); });
  $('.filter').addEventListener('submit', e => e.preventDefault());
  leer.addEventListener('click', e => { if (!e.target.closest('[data-zurueck]')) return; filter.form = ''; filter.veggie = false; $('.filter').reset(); $('.filter').elements.form.value = ''; $('.filter').elements.veggie.checked = false; malen(); $('.filter input').focus(); });
  $('.anhalten').addEventListener('click', e => { angehalten = !angehalten; e.currentTarget.setAttribute('aria-pressed', angehalten); spiess.halte(angehalten); });
  malen();
  return { update: malen, ende() { lagen = spiess.lagen(); spiess.ende(); } };
}
