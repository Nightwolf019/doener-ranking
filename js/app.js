import { createStore } from './store.js';
import { zeigeAnmeldung, zeigePerson } from './ansichten/start.js';
import { zeigeRangliste } from './ansichten/rangliste.js';
import { zeigeBewerten } from './ansichten/bewerten.js';
import { zeigeLaden } from './ansichten/laden.js';
import { zeigeRad } from './ansichten/rad.js';

const $ = id => document.getElementById(id);
const app = $('app'), menue = $('menue'), leiste = $('leiste'), hinweisFeld = $('hinweis');
const ROUTEN = { '': zeigeRangliste, bewerten: zeigeBewerten, laden: zeigeLaden, rad: zeigeRad, ich: zeigePerson };

let store, daten = null, ansicht = null, hinweisUhr;

function hinweis(text) {
  hinweisFeld.textContent = text; hinweisFeld.hidden = false;
  clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => { hinweisFeld.hidden = true; }, 6000);
}
const merkplatz = () => 'doener-ich-' + store.modus;
function ichLesen() { try { return JSON.parse(localStorage.getItem(merkplatz())); } catch { return null; } }

const kontext = {
  get store() { return store; },
  get daten() { return daten; },
  get ich() { const g = ichLesen(); return g && (daten?.personen.find(p => p.id === g.id) ?? g); },
  setIch(person) { try { localStorage.setItem(merkplatz(), JSON.stringify(person)); } catch { hinweis('Dieses Gerät kann sich deinen Namen nicht merken.'); } },
  gehe(ziel) { if (location.hash === ziel) zeige(); else location.hash = ziel; },
  hinweis,
};

function leisteZeigen() {
  const text = [store?.modus === 'vorschau' && 'Vorschau mit Beispieldaten – nur auf diesem Gerät', !navigator.onLine && 'Offline – Neues wird später übertragen'].filter(Boolean).join(' · ');
  leiste.textContent = text; leiste.hidden = !text;
}

function zeige() {
  if (!daten) return;
  const [name = '', ...teile] = location.hash.replace(/^#\/?/, '').split('/');
  const angemeldet = !!kontext.ich;
  const route = angemeldet ? (name in ROUTEN ? name : '') : 'ich';
  ansicht?.ende?.();
  app.replaceChildren(); app.dataset.ansicht = route || 'rangliste';
  menue.hidden = !angemeldet;
  for (const a of menue.children) {
    if (a.getAttribute('href') === '#/' + route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  ansicht = ROUTEN[route](app, kontext, ...teile);
  scrollTo(0, 0);
}

async function start() {
  store = await createStore();
  store.onFehler(e => hinweis(e.message));
  leisteZeigen();
  if (!(await store.angemeldet())) await new Promise(fertig => zeigeAnmeldung(app, store, fertig));
  store.abonnieren(neu => {
    const erstes = !daten;
    daten = neu;
    if (erstes) zeige(); else ansicht?.update?.();
  });
}

addEventListener('hashchange', zeige);
addEventListener('online', leisteZeigen); addEventListener('offline', leisteZeigen);
if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});
start().catch(e => { app.innerHTML = '<p class="laden-warten"></p>'; app.firstChild.textContent = 'Start fehlgeschlagen: ' + e.message; });
