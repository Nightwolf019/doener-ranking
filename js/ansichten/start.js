import { esc, memberId } from '../logik.js';
import { spiessSvg } from '../grafik/spiess.js';

const AVATARE = ['🥙', '🦊', '🐻', '🐸', '🐼', '🦁', '🐙', '🦄', '🐔', '🐺', '🦖', '👽', '🤖', '👑', '🌶️', '🧄'];
const buehne = text => `<section class="buehne buehne-start"><div class="glut"></div>${spiessSvg(10)}<h1>Döner&shy;Ranking</h1><p>${text}</p></section>`;

export function zeigeAnmeldung(ziel, store, fertig) {
  ziel.dataset.ansicht = 'start';
  ziel.innerHTML = buehne('Nur für geladene Gäste. Mit alles.') + `<form class="karte stapel">
    <label for="pw">Gruppenpasswort</label><input id="pw" type="password" autocomplete="current-password" required>
    <p class="fehler" role="alert"></p><button class="knopf">Aufmachen</button></form>`;
  const form = ziel.querySelector('form'), knopf = form.querySelector('button'), fehler = form.querySelector('.fehler');
  form.addEventListener('submit', async e => {
    e.preventDefault(); knopf.disabled = true; fehler.textContent = '';
    try { await store.anmelden(form.pw.value); ziel.innerHTML = '<p class="laden-warten">Der Spieß wird angeheizt …</p>'; fertig(); }
    catch (err) { fehler.textContent = err.message; knopf.disabled = false; form.pw.select(); }
  });
}

export function zeigePerson(ziel, k) {
  const ich = k.ich;
  const nehmen = p => { k.setIch(p); k.gehe('#/'); };
  ziel.innerHTML = buehne(ich ? 'Wer isst gerade?' : 'Wer bist du?') + `<div class="vorhandene"></div>
    <form class="karte stapel"><h2>Neu dabei?</h2>
    <label for="name">Dein Name</label><input id="name" maxlength="30" autocomplete="nickname" required>
    <fieldset class="avatare"><legend>Dein Avatar</legend>${AVATARE.map((a, i) => `<label><input type="radio" name="avatar" value="${a}" ${i ? '' : 'checked'}><span>${a}</span></label>`).join('')}</fieldset>
    <p class="fehler" role="alert"></p><button class="knopf">Los geht’s</button></form>
    <details class="karte bearbeiten entfernen"><summary>Person entfernen</summary><div class="stapel"><label for="weg-wer">Wen?</label><select id="weg-wer"></select><button type="button" class="knopf knopf-leise">Person löschen</button></div></details>`;
  const weg = ziel.querySelector('.entfernen'), wegWer = weg.querySelector('select');
  weg.querySelector('button').addEventListener('click', () => {
    const p = k.daten.personen.find(x => x.id === wegWer.value), dazu = k.daten.bewertungen.filter(b => b.personId === p?.id);
    if (!p || !confirm(`${p.name} mit ${dazu.length === 1 ? 'einer Bewertung' : dazu.length + ' Bewertungen'} für alle löschen?`)) return;
    dazu.forEach(b => k.store.bewertungLoeschen(b.id)); k.store.personLoeschen(p.id);
  });
  const kasten = ziel.querySelector('.vorhandene'), form = ziel.querySelector('form');
  function update() {
    const liste = [...k.daten.personen].sort((a, b) => a.name.localeCompare(b.name, 'de'));
    kasten.hidden = weg.hidden = !liste.length;
    const wahl = wegWer.value; wegWer.innerHTML = liste.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join(''); if (liste.some(p => p.id === wahl)) wegWer.value = wahl;
    kasten.innerHTML = '<h2>Schon dabei? Tipp dich an.</h2><div class="personen">' + liste.map(p => `<button type="button" class="person" data-id="${esc(p.id)}" aria-pressed="${p.id === ich?.id}"><span class="avatar">${esc(p.avatar)}</span>${esc(p.name)}</button>`).join('') + '</div>';
  }
  update();
  kasten.addEventListener('click', e => { const b = e.target.closest('.person'); if (b) nehmen(k.daten.personen.find(p => p.id === b.dataset.id)); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name) { form.querySelector('.fehler').textContent = 'Wie heißt du?'; return; }
    const id = memberId(name), da = k.daten.personen.find(p => p.id === id);
    const person = da ?? { id, name, avatar: form.elements.avatar.value };
    if (!da) k.store.personSpeichern(person);
    nehmen(person);
  });
  return { update };
}
