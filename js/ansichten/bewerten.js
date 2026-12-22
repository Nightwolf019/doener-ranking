import { KATEGORIEN, GERICHTE, stufe, note, zahl, esc, heute, neueId, preisLesen } from '../logik.js';
import { doener } from '../grafik/doener.js';
import { ortsfelder, ortssuche } from './ortssuche.js';
import { konfetti } from '../grafik/konfetti.js';

const URTEIL = [[9, 'Legendär'], [8, 'Richtig stark'], [6.5, 'Gerne wieder'], [5, 'Kann man machen'], [3, 'Nur im Notfall'], [0, 'Finger weg']];
const gleich = (a, b) => a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de');

export function zeigeBewerten(ziel, k, ladenId, bewertungId) {
  const alt = bewertungId && k.daten.bewertungen.find(b => b.id === bewertungId && b.personId === k.ich.id);
  const werte = alt ? { ...alt.werte } : Object.fromEntries(KATEGORIEN.map(x => [x.id, 5]));
  const id = alt?.id ?? neueId(), neuerLadenId = neueId();
  const gerichtWahl = !alt?.gericht ? GERICHTE[0] : GERICHTE.includes(alt.gericht) ? alt.gericht : 'Etwas anderes';
  ziel.innerHTML = `<header class="kopf"><h1>${alt ? 'Nachwürzen' : 'Bewerten'}</h1></header>
  <div class="buehne buehne-doener"><div class="doener-platz"></div><output class="live-note" aria-label="Note bisher"></output></div>
  <form class="stapel" novalidate>
    <section class="karte stapel">
      <label for="laden">Welcher Laden?</label><select id="laden"></select>
      <div class="stapel neu" hidden>${ortsfelder()}</div>
      <p class="fehler" id="laden-fehler" role="alert"></p>
    </section>
    <section class="karte stapel">
      <fieldset class="gerichte"><legend>Was gab’s?</legend>${[...GERICHTE, 'Etwas anderes'].map(g => `<label><input type="radio" name="gericht" value="${g}" ${g === gerichtWahl ? 'checked' : ''}><span>${g}</span></label>`).join('')}</fieldset>
      <div class="stapel gericht-frei" hidden><label for="gericht-text">Was genau?</label><input id="gericht-text" maxlength="40" autocomplete="off"></div>
      <p class="fehler" id="gericht-fehler" role="alert"></p>
    </section>
    <section class="karte preisschild">
      <label for="preis">Was hat’s gekostet?</label>
      <span class="preis-eingabe"><input id="preis" inputmode="decimal" autocomplete="off" placeholder="7,50" maxlength="8" aria-describedby="preis-fehler"><span aria-hidden="true">€</span></span>
      <p class="fehler" id="preis-fehler" role="alert"></p>
    </section>
    <section class="karte regler-liste">${KATEGORIEN.map(x => `<div class="regler">
      <label for="r-${x.id}">${x.name}</label>${x.gewicht > 1 ? '<small class="doppelt">zählt doppelt</small>' : ''}<span class="stufe" id="s-${x.id}"></span>
      <input type="range" id="r-${x.id}" data-kat="${x.id}" min="1" max="10" step="1" value="${werte[x.id]}"></div>`).join('')}
    </section>
    <section class="karte stapel">
      <label for="datum">Wann wart ihr da?</label><input id="datum" type="date" max="${heute()}" value="${alt?.datum ?? heute()}">
      <label for="kommentar">Kommentar</label><textarea id="kommentar" rows="3" maxlength="500" placeholder="Was muss die Gruppe wissen?"></textarea>
    </section>
    <button class="knopf knopf-gross">${alt ? 'Änderung speichern' : 'Bewertung abgeben'}</button>
  </form>`;
  const $ = s => ziel.querySelector(s), auswahl = $('#laden'), form = $('form');
  const bild = doener($('.doener-platz'));

  let optionen = '';
  function laedenFuellen(wahl) {
    const liste = [...k.daten.laeden].sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const html = '<option value="">Bitte wählen</option><option value="neu">+ Neuer Laden</option>'
      + liste.map(l => `<option value="${esc(l.id)}">${esc(l.name)}${l.ort && liste.some(x => x !== l && gleich(x.name, l.name)) ? ` (${esc(l.ort)})` : ''}</option>`).join('');
    if (html !== optionen) { auswahl.innerHTML = optionen = html; } // sonst klappt eine offene Auswahl zu
    auswahl.value = wahl; if (auswahl.selectedIndex < 0) auswahl.value = '';
    $('.neu').hidden = auswahl.value !== 'neu';
  }
  laedenFuellen(alt?.ladenId ?? ladenId ?? (k.daten.laeden.length ? '' : 'neu'));
  if (alt) { $('#preis').value = alt.preis === null ? '' : alt.preis.toFixed(2).replace('.', ','); $('#kommentar').value = alt.kommentar; }

  const gericht = () => form.elements.gericht.value;
  const freiZeigen = () => { $('.gericht-frei').hidden = gericht() !== 'Etwas anderes'; };
  if (gerichtWahl === 'Etwas anderes') $('#gericht-text').value = alt.gericht;
  freiZeigen();
  $('.gerichte').addEventListener('change', () => { freiZeigen(); $('#gericht-fehler').textContent = ''; });
  const suche = ortssuche($('.neu'), {
    laeden: () => k.daten.laeden, onEigener: l => { laedenFuellen(l.id); auswahl.focus(); },
    nahe: k.daten.laeden.findLast(l => l.lat != null) ?? null,
  });

  function reglerZeigen(kat) {
    const r = $('#r-' + kat.id), w = werte[kat.id], wort = stufe(kat, w);
    r.style.setProperty('--fuellung', (w - 1) / 9 * 100 + '%'); r.setAttribute('aria-valuetext', `${w} von 10, ${wort}`);
    $('#s-' + kat.id).innerHTML = `${esc(wort)} <b>${w}</b>`;
    bild.setze(kat.id, w); $('.live-note').textContent = zahl(note(werte));
  }
  KATEGORIEN.forEach(reglerZeigen);

  auswahl.addEventListener('change', () => { $('.neu').hidden = auswahl.value !== 'neu'; $('#laden-fehler').textContent = ''; if (auswahl.value === 'neu') $('#ladenname').focus(); });
  form.addEventListener('input', e => {
    const kat = KATEGORIEN.find(x => x.id === e.target.dataset.kat);
    if (!kat) return;
    werte[kat.id] = Number(e.target.value); reglerZeigen(kat); bild.stups();
  });

  let fertig = false;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (fertig) return;
    const melde = (feld, text, sel) => { $(feld).textContent = text; if (text) $(sel).focus(); return !!text; };
    const ort = suche.werte(), neu = auswahl.value === 'neu';
    if (melde('#laden-fehler', !auswahl.value ? 'Wähle zuerst einen Laden.' : neu && !ort.name ? 'Wie heißt der Laden?' : '', neu ? '#ladenname' : '#laden')) return;
    const essen = gericht() === 'Etwas anderes' ? $('#gericht-text').value.trim() : gericht();
    if (melde('#gericht-fehler', essen ? '' : 'Was hast du gegessen?', '#gericht-text')) return;
    const preis = preisLesen($('#preis').value);
    if (melde('#preis-fehler', Number.isNaN(preis) ? 'Bitte einen Betrag wie 7,50 eingeben.' : '', '#preis')) return;
    fertig = true;
    let laden = neu ? k.daten.laeden.find(l => gleich(l.name, ort.name) && gleich(l.ort, ort.ort)) : k.daten.laeden.find(l => l.id === auswahl.value);
    if (!laden) { laden = { id: neuerLadenId, ...ort, von: k.ich.id, erstellt: Date.now() }; k.store.ladenSpeichern(laden); }
    k.store.bewertungSpeichern({ id, ladenId: laden.id, personId: k.ich.id, werte, gericht: essen, preis, datum: $('#datum').value || heute(), kommentar: $('#kommentar').value.trim(), erstellt: alt?.erstellt ?? Date.now() });
    stempeln(laden);
  });

  let dialog;
  function stempeln(laden) {
    const n = Math.round(note(werte) * 10) / 10;
    dialog = document.createElement('dialog'); dialog.className = 'ergebnis';
    dialog.innerHTML = `<div class="quittung"><p>${esc(laden.name)}</p><div class="stempel"><strong>${zahl(n)}</strong><span>${URTEIL.find(([ab]) => n >= ab)[1]}</span></div>
      <button class="knopf" data-ziel="#/">Zur Rangliste</button><button class="knopf knopf-leise" data-ziel="#/laden/${encodeURIComponent(laden.id)}">Zum Laden</button></div>`;
    dialog.addEventListener('click', e => { const z = e.target.dataset.ziel; if (z) { dialog.close(); k.gehe(z); } });
    dialog.addEventListener('cancel', e => { e.preventDefault(); dialog.close(); k.gehe('#/'); });
    document.body.append(dialog); dialog.showModal();
    if (n >= 9) konfetti(dialog.querySelector('.stempel'));
  }
  return { update() { if (!fertig) laedenFuellen(auswahl.value); }, ende() { suche.ende(); dialog?.remove(); } };
}
