import { KATEGORIEN, rangliste, profile, note, esc, zahl, euro, datumText } from '../logik.js';
import { netzSvg } from '../grafik/netz.js';

export function zeigeLaden(ziel, k, roh = '') {
  const id = decodeURIComponent(roh);
  let bearbeiten = false, allein = null;
  // Farbe hängt an der Person, nicht an ihrer Position im Laden.
  const farbe = pid => { const i = k.daten.personen.map(p => p.id).sort().indexOf(pid); return i >= 0 && i < 6 ? `var(--p${i + 1})` : 'var(--leise)'; };
  const person = pid => k.daten.personen.find(p => p.id === pid) ?? { name: 'Unbekannt', avatar: '🥙' };

  function malen() {
    const e = rangliste(k.daten.laeden, k.daten.bewertungen).find(x => x.laden.id === id);
    if (!e) { ziel.innerHTML = '<header class="kopf"><h1>Hoppla</h1></header><section class="karte leer"><p>Diesen Laden gibt es nicht (mehr).</p><a class="knopf" href="#/">Zur Rangliste</a></section>'; return; }
    const eigene = k.daten.bewertungen.filter(b => b.ladenId === id).sort((a, b) => b.datum.localeCompare(a.datum) || b.erstellt - a.erstellt);
    const profil = profile(eigene).map(p => ({ ...p, ...person(p.personId), personId: p.personId, farbe: farbe(p.personId) }));
    const mittel = kat => profil.length ? eigene.reduce((s, b) => s + b.werte[kat.id], 0) / eigene.length : 0;
    ziel.innerHTML = `<header class="kopf kopf-laden"><div><a class="zurueck" href="#/">Rangliste</a><h1>${esc(e.laden.name)}</h1>
        <p>${[e.laden.ort && esc(e.laden.ort), e.preis !== null && `Ø ${euro(e.preis)}`].filter(Boolean).join(' · ')}</p></div>
        ${e.note !== null ? `<div class="siegel"><strong>${zahl(e.note)}</strong><span>Platz ${e.platz}</span></div>` : ''}</header>
      <a class="knopf" href="#/bewerten/${encodeURIComponent(id)}">Hier war ich auch</a>
      ${eigene.length ? `<section class="karte"><h2>Geschmacksprofil</h2>${netzSvg(profil)}
        <div class="legende">${profil.map(p => `<button type="button" data-person="${esc(p.personId)}" aria-pressed="${allein === p.personId}" style="--farbe:${p.farbe}"><i></i>${esc(p.avatar)} ${esc(p.name)}</button>`).join('')}</div>
        <details><summary>Alle Werte als Tabelle</summary><div class="tabelle"><table><thead><tr><th scope="col">Kategorie</th><th scope="col">Schnitt</th>${profil.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead>
        <tbody>${KATEGORIEN.map(kat => `<tr><th scope="row">${kat.name}</th><td><b>${zahl(mittel(kat))}</b></td>${profil.map(p => `<td>${zahl(p.werte[kat.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>
      <h2>Besuche</h2><ul class="besuche">${eigene.map(b => { const p = person(b.personId), meins = b.personId === k.ich.id; return `<li class="karte besuch">
        <span class="avatar">${esc(p.avatar)}</span><div><b>${esc(p.name)}</b><small>${datumText(b.datum)}${b.preis !== null ? ' · ' + euro(b.preis) : ''}</small>
        ${b.kommentar ? `<p>${esc(b.kommentar)}</p>` : ''}
        ${meins ? `<span class="aktionen"><a href="#/bewerten/${encodeURIComponent(id)}/${encodeURIComponent(b.id)}">Ändern</a><button type="button" data-weg="${esc(b.id)}">Löschen</button></span>` : ''}</div>
        <strong class="note">${zahl(note(b.werte))}</strong></li>`; }).join('')}</ul>` : '<section class="karte leer"><h2>Noch keine Note</h2><p>Hier hat noch niemand bewertet.</p></section>'}
      <details class="karte bearbeiten"><summary>Laden bearbeiten</summary><form class="stapel">
        <label for="ladenname">Name des Ladens</label><input id="ladenname" maxlength="60" required value="${esc(e.laden.name)}">
        <label for="ort">Stadtteil oder Straße</label><input id="ort" maxlength="60" value="${esc(e.laden.ort)}">
        <button class="knopf">Speichern</button>${eigene.length ? '' : '<button type="button" class="knopf knopf-leise" data-laden-weg>Laden löschen</button>'}</form></details>`;
    hervorheben();
    const details = ziel.querySelector('.bearbeiten');
    details.addEventListener('toggle', () => { bearbeiten = details.open; });
    ziel.querySelector('form').addEventListener('submit', ev => {
      ev.preventDefault(); const f = ev.target.elements, name = f.ladenname.value.trim();
      if (!name) return;
      bearbeiten = false; k.store.ladenSpeichern({ ...e.laden, name, ort: f.ort.value.trim() }); malen();
    });
  }
  function hervorheben() {
    ziel.querySelectorAll('.netz-person').forEach(g => g.classList.toggle('gedimmt', !!allein && g.dataset.person !== allein));
    ziel.querySelectorAll('.legende button').forEach(b => b.setAttribute('aria-pressed', b.dataset.person === allein));
  }
  function klick(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.person) { allein = allein === b.dataset.person ? null : b.dataset.person; hervorheben(); }
    if (b.dataset.weg && confirm('Diese Bewertung wirklich löschen?')) k.store.bewertungLoeschen(b.dataset.weg);
    if ('ladenWeg' in b.dataset && confirm('Diesen Laden wirklich löschen?')) { k.store.ladenLoeschen(id); k.gehe('#/'); }
  }
  ziel.addEventListener('click', klick);
  malen();
  // Während jemand den Laden bearbeitet, nicht das Formular unter den Fingern ersetzen.
  return { update() { if (!bearbeiten) malen(); }, ende() { ziel.removeEventListener('click', klick); } };
}
