import { esc } from '../logik.js';
import { sucheOrte, eigeneTreffer } from '../orte.js';

const PLATZ = 'doener-naehe';
const naeheLesen = () => { try { return JSON.parse(localStorage.getItem(PLATZ)); } catch { return null; } };

/** HTML für Name und Adresse eines Ladens; danach `ortssuche` auf dem umgebenden Element aufrufen. */
export const ortsfelder = (laden = { name: '', ort: '' }) => `<div class="suche">
    <label for="ladenname">Name des Ladens</label>
    <input id="ladenname" maxlength="60" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="vorschlaege" value="${esc(laden.name)}">
    <ul id="vorschlaege" class="vorschlaege" role="listbox" aria-label="Vorschläge" hidden></ul></div>
  <p class="suche-info" role="status"></p>
  <button type="button" class="naehe">Vorschläge aus meiner Nähe</button>
  <label for="ort">Adresse</label><input id="ort" maxlength="120" autocomplete="off" value="${esc(laden.ort)}">
  <small class="quelle">Vorschläge: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a></small>`;

/** `laeden()` liefert die eigenen Läden, `onEigener(laden)` wird bei Wahl eines davon gerufen. */
export function ortssuche(ziel, { laeden = () => [], onEigener, start = null, nahe = null } = {}) {
  const $ = s => ziel.querySelector(s), name = $('#ladenname'), ort = $('#ort'), liste = $('#vorschlaege'), info = $('.suche-info'), knopf = $('.naehe');
  let koordinaten = start, treffer = [], aktiv = -1, uhr, abbruch;

  function zeigen() {
    aktiv = -1; name.removeAttribute('aria-activedescendant');
    liste.innerHTML = treffer.map((v, i) => `<li role="option" id="vorschlag-${i}" data-i="${i}" aria-selected="false"><b>${esc(v.name)}</b><small>${v.id ? 'Schon in eurer Liste' : esc(v.ort || 'Ohne Adresse')}</small></li>`).join('');
    liste.hidden = !treffer.length; name.setAttribute('aria-expanded', String(!!treffer.length));
  }
  function schliessen() { clearTimeout(uhr); abbruch?.abort(); treffer = []; zeigen(); }
  function waehlen(i) {
    const v = treffer[i]; schliessen(); info.textContent = '';
    if (v.id) return onEigener(v);
    name.value = v.name; ort.value = v.ort; koordinaten = { lat: v.lat, lon: v.lon };
  }
  async function suchen() {
    const text = name.value.trim(), eigene = eigeneTreffer(laeden(), text);
    abbruch?.abort(); const meine = abbruch = new AbortController();
    try {
      const orte = await sucheOrte(text, naeheLesen() ?? nahe, meine.signal);
      if (meine.signal.aborted) return;
      treffer = [...eigene, ...orte];
      info.textContent = treffer.length ? '' : 'Nichts gefunden. Häng die Stadt an oder trag die Adresse selbst ein.';
    } catch {
      if (meine.signal.aborted) return;
      treffer = eigene; info.textContent = 'Vorschläge sind gerade nicht erreichbar. Trag die Adresse einfach selbst ein.';
    }
    zeigen();
  }
  name.addEventListener('input', () => {
    clearTimeout(uhr); abbruch?.abort(); info.textContent = '';
    if (name.value.trim().length < 3) { treffer = []; zeigen(); return; }
    uhr = setTimeout(suchen, 350);
  });
  name.addEventListener('keydown', e => {
    if (e.key === 'Escape') schliessen();
    if (e.key === 'Enter' && !liste.hidden) { e.preventDefault(); if (aktiv >= 0) waehlen(aktiv); else schliessen(); }
    if (treffer.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); aktiv = (aktiv + (e.key === 'ArrowDown' ? 1 : aktiv < 0 ? 0 : -1) + treffer.length) % treffer.length;
      [...liste.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === aktiv)));
      name.setAttribute('aria-activedescendant', 'vorschlag-' + aktiv); liste.children[aktiv].scrollIntoView({ block: 'nearest' });
    }
  });
  name.addEventListener('blur', schliessen);
  liste.addEventListener('pointerdown', e => e.preventDefault()); // Fokus bleibt im Feld, sonst schließt die Liste vor dem Klick
  liste.addEventListener('mousedown', e => e.preventDefault());
  liste.addEventListener('click', e => { const li = e.target.closest('li'); if (li) waehlen(Number(li.dataset.i)); });
  ort.addEventListener('input', () => { koordinaten = null; });
  knopf.hidden = !navigator.geolocation;
  knopf.addEventListener('click', () => {
    info.textContent = 'Standort wird gesucht …';
    navigator.geolocation.getCurrentPosition(p => {
      // Auf etwa einen Kilometer gerundet; bleibt auf dem Gerät und geht nur mit der Suchanfrage hinaus.
      const hier = { lat: Number(p.coords.latitude.toFixed(2)), lon: Number(p.coords.longitude.toFixed(2)) };
      try { localStorage.setItem(PLATZ, JSON.stringify(hier)); } catch { nahe = hier; }
      info.textContent = 'Läden in deiner Nähe kommen jetzt zuerst.'; name.focus(); if (name.value.trim().length >= 3) suchen();
    }, () => { info.textContent = 'Standort nicht verfügbar. Häng stattdessen die Stadt an den Namen.'; }, { timeout: 10000, maximumAge: 600000 });
  });
  return { werte: () => ({ name: name.value.trim(), ort: ort.value.trim(), lat: koordinaten?.lat ?? null, lon: koordinaten?.lon ?? null }), ende: schliessen };
}
