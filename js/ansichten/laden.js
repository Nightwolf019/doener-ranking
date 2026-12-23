import { KATEGORIEN, MIN_BEWERTER, rangliste, zaehlende, profile, mittel, note, esc, zahl, euro, datumText, sorteText } from '../logik.js';
import { ortsfelder, ortssuche } from './ortssuche.js';
import { kartenLink } from '../orte.js';
import { netzSvg } from '../grafik/netz.js';

export function zeigeLaden(ziel, k, roh = '') {
  let id = roh, allein = null, zuletzt = '', formular = '';
  try { id = decodeURIComponent(roh); } catch { /* kaputter Link: Laden wird nicht gefunden */ }
  ziel.innerHTML = '<div class="laden-inhalt frisch"></div><details class="karte bearbeiten"><summary>Laden bearbeiten</summary><form class="stapel"></form></details>';
  const inhalt = ziel.querySelector('.laden-inhalt'), details = ziel.querySelector('.bearbeiten');
  let suche = null;
  // Farbe hängt an der Person, nicht an ihrer Position im Laden.
  const farbe = pid => { const i = k.daten.personen.map(p => p.id).sort().indexOf(pid); return i >= 0 && i < 6 ? `var(--p${i + 1})` : 'var(--leise)'; };
  const person = pid => k.daten.personen.find(p => p.id === pid) ?? { name: 'Unbekannt', avatar: '🥙' };

  function malen() {
    const e = rangliste(k.daten.laeden, k.daten.bewertungen).find(x => x.laden.id === id);
    details.hidden = !e;
    if (!e) { zuletzt = ''; inhalt.innerHTML = '<header class="kopf"><h1>Hoppla</h1></header><section class="karte leer"><p>Diesen Laden gibt es nicht (mehr).</p><a class="knopf" href="#/">Zur Rangliste</a></section>'; return; }
    const eigene = k.daten.bewertungen.filter(b => b.ladenId === id).sort((a, b) => b.datum.localeCompare(a.datum) || b.erstellt - a.erstellt);
    const profil = profile(eigene).map(p => ({ ...p, ...person(p.personId), personId: p.personId, farbe: farbe(p.personId) }));
    const zaehlt = zaehlende(eigene), wert = n => n == null ? '–' : zahl(n);
    // Verdeckt: Wer selbst noch nicht bewertet hat, sieht nur die Gesamtnote. Das ist eine Anzeigeregel, kein Schutz.
    const offen = eigene.some(b => b.personId === k.ich.id);
    const sorten = [['Döner', { form: 'doener' }], ['Yufka', { form: 'yufka' }], ['Vegetarisch', { veggie: true }]]
      .map(([name, f]) => [name, rangliste([e.laden], eigene, f)[0].note]).filter(([, n]) => n !== null);
    const html = `<header class="kopf kopf-laden"><div><a class="zurueck" href="#/">Rangliste</a><h1>${esc(e.laden.name)}</h1>
        <p>${[`<a href="${esc(kartenLink(e.laden))}" target="_blank" rel="noopener">${esc(e.laden.ort || 'In Google Maps suchen')}</a>`, e.preis !== null && `Ø ${euro(e.preis)}`].filter(Boolean).join(' · ')}</p></div>
        ${e.note !== null ? `<div class="siegel"><strong>${zahl(e.note)}</strong><span>Platz ${e.platz}</span></div>` : ''}</header>
      ${sorten.length ? `<ul class="sorten" aria-label="Note je Sorte">${sorten.map(([name, n]) => `<li>${name} <b>${zahl(n)}</b></li>`).join('')}</ul>` : ''}
      ${eigene.length && e.note === null ? `<p class="unterzeile">Noch dünn belegt: Eine Note gibt es ab ${MIN_BEWERTER} Bewertern.</p>` : ''}
      <a class="knopf" href="#/bewerten/${encodeURIComponent(id)}">${offen ? 'Nochmal hier gewesen' : 'Hier war ich auch'}</a>
      ${eigene.length && !offen ? `<section class="karte leer verdeckt"><h2>Noch eingewickelt</h2><p>${e.anzahl === 1 ? 'Eine Person hat' : e.anzahl + ' Leute haben'} hier schon bewertet. Was sie sagen, siehst du nach deiner eigenen Bewertung.</p></section>` : eigene.length ? `<section class="karte"><h2>Geschmacksprofil</h2>${netzSvg(profil)}
        <div class="legende">${profil.map((p, n) => `<button type="button" class="strich-${n % 3}" data-person="${esc(p.personId)}" aria-pressed="${allein === p.personId}" style="--farbe:${p.farbe}">${profil.length > 1 ? '<svg viewBox="0 0 28 6" aria-hidden="true"><line x1="2" y1="3" x2="26" y2="3"/></svg>' : '<i></i>'}${esc(p.avatar)} ${esc(p.name)}</button>`).join('')}</div>
        <details><summary>Alle Werte als Tabelle</summary><div class="tabelle"><table><thead><tr><th scope="col">Kategorie</th><th scope="col">Schnitt</th>${profil.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead>
        <tbody>${KATEGORIEN.map(kat => `<tr><th scope="row">${kat.name}</th><td><b>${wert(mittel(zaehlt, kat.id))}</b></td>${profil.map(p => `<td>${wert(p.werte[kat.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>
      <h2>Besuche</h2><ul class="besuche">${eigene.map(b => { const p = person(b.personId), meins = b.personId === k.ich.id; return `<li class="karte besuch">
        <span class="avatar">${esc(p.avatar)}</span><div><b>${esc(p.name)}</b><small>${sorteText(b) ? esc(sorteText(b)) + ' · ' : ''}${esc(datumText(b.datum))}${b.preis !== null ? ' · ' + euro(b.preis) : ''}</small>
        ${b.kommentar ? `<p>${esc(b.kommentar)}</p>` : ''}
        ${meins ? `<span class="aktionen"><a href="#/bewerten/${encodeURIComponent(id)}/${encodeURIComponent(b.id)}">Ändern</a><button type="button" data-weg="${esc(b.id)}">Löschen</button></span>` : ''}</div>
        <strong class="note">${zahl(note(b.werte))}</strong></li>`; }).join('')}</ul>` : '<section class="karte leer"><h2>Noch keine Note</h2><p>Hier hat noch niemand bewertet.</p></section>'}`;
    if (html !== zuletzt) {
      const offen = inhalt.querySelector('details')?.open;
      inhalt.classList.toggle('frisch', !zuletzt); // Diagramm nur beim ersten Mal aufgehen lassen
      inhalt.innerHTML = zuletzt = html;
      if (offen) inhalt.querySelector('details')?.setAttribute('open', '');
      hervorheben();
    }
    if (!details.open) formularFuellen(e.laden);
  }
  // Das Formular steht getrennt, damit Neuigkeiten aus der Gruppe keine Eingaben überschreiben.
  function formularFuellen(laden) {
    const html = `${ortsfelder(laden)}<button class="knopf">Speichern</button><button type="button" class="knopf knopf-leise" data-laden-weg>Laden löschen</button>`;
    if (html === formular) return;
    const form = details.querySelector('form');
    suche?.ende(); form.innerHTML = formular = html;
    suche = ortssuche(form, { start: laden.lat != null ? { lat: laden.lat, lon: laden.lon } : null });
  }
  details.addEventListener('toggle', () => { if (!details.open) { formular = ''; malen(); } });
  details.querySelector('form').addEventListener('submit', ev => {
    ev.preventDefault(); const neu = suche.werte(), laden = k.daten.laeden.find(l => l.id === id);
    if (!neu.name || !laden) return;
    details.open = false; k.store.ladenSpeichern({ ...laden, ...neu });
  });
  function hervorheben() {
    ziel.querySelectorAll('.netz-person').forEach(g => {
      g.classList.toggle('gedimmt', !!allein && g.dataset.person !== allein);
      g.classList.toggle('gewaehlt', g.dataset.person === allein);
    });
    ziel.querySelectorAll('.legende button').forEach(b => b.setAttribute('aria-pressed', b.dataset.person === allein));
  }
  function klick(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.person) { allein = allein === b.dataset.person ? null : b.dataset.person; hervorheben(); }
    if (b.dataset.weg) {
      const alt = k.daten.bewertungen.find(x => x.id === b.dataset.weg); if (!alt) return;
      k.store.bewertungLoeschen(alt.id);
      k.hinweis('Bewertung gelöscht.', { text: 'Rückgängig', tun: () => k.store.bewertungSpeichern(alt) });
    }
    if ('ladenWeg' in b.dataset) {
      const dazu = k.daten.bewertungen.filter(x => x.ladenId === id);
      if (!confirm(dazu.length ? `Diesen Laden mit ${dazu.length === 1 ? 'einer Bewertung' : dazu.length + ' Bewertungen'} für alle löschen?` : 'Diesen Laden wirklich löschen?')) return;
      dazu.forEach(x => k.store.bewertungLoeschen(x.id)); k.store.ladenLoeschen(id); k.gehe('#/');
    }
  }
  ziel.addEventListener('click', klick);
  malen();
  return { update: malen, ende() { suche?.ende(); ziel.removeEventListener('click', klick); } };
}
