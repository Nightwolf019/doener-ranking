import { createStore } from './store.js';
import { zeigeAnmeldung, zeigePerson } from './ansichten/start.js';
import { zeigeRangliste } from './ansichten/rangliste.js';
import { zeigeBewerten } from './ansichten/bewerten.js';
import { zeigeLaden } from './ansichten/laden.js';
import { zeigeRad } from './ansichten/rad.js';
import { rangliste } from './logik.js';

const $ = id => document.getElementById(id);
const app = $('app'), spalte = $('spalte'), breit = matchMedia('(min-width: 1000px)'), menue = $('menue'), leiste = $('leiste'), hinweisFeld = $('hinweis');
const ROUTEN = { '': zeigeRangliste, bewerten: zeigeBewerten, laden: zeigeLaden, rad: zeigeRad, ich: zeigePerson };

let store, daten = null, ansicht = null, links = null, hinweisUhr;

/** `aktion` = {text, tun} zeigt einen Knopf, etwa „Rückgängig“. */
function hinweis(text, aktion) {
  (document.querySelector('dialog[open]') ?? document.body).append(hinweisFeld); // über einem offenen Dialog sichtbar
  const zu = () => { hinweisFeld.hidden = true; };
  hinweisFeld.textContent = text; hinweisFeld.hidden = false;
  if (aktion) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = aktion.text;
    b.addEventListener('click', () => { zu(); aktion.tun(); }); hinweisFeld.append(b);
  }
  clearTimeout(hinweisUhr); hinweisUhr = setTimeout(zu, aktion ? 8000 : 6000);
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
  const route = angemeldet ? (Object.hasOwn(ROUTEN, name) ? name : '') : 'ich';
  ansicht?.ende?.();
  app.replaceChildren(); app.dataset.ansicht = route || 'rangliste';
  menue.hidden = !angemeldet;
  for (const a of menue.children) {
    if (a.getAttribute('href') === '#/' + route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  // Am PC bleibt der Spieß links stehen, rechts steht die gewählte Ansicht oder der Erstplatzierte.
  const zwei = breit.matches && angemeldet;
  document.body.classList.toggle('zweispaltig', zwei);
  if (!zwei) { links?.ende(); links = null; spalte.replaceChildren(); } else if (!links || links.ich !== kontext.ich.id) { links?.ende(); links = zeigeRangliste(spalte, kontext); links.ich = kontext.ich.id; }
  spalte.hidden = !zwei;
  if (zwei && !route) {
    const erster = rangliste(daten.laeden, daten.bewertungen).find(e => e.platz);
    app.dataset.ansicht = 'laden';
    ansicht = erster ? zeigeLaden(app, kontext, encodeURIComponent(erster.laden.id)) : (app.innerHTML = '<section class="karte leer"><h2>Wo wart ihr zuletzt?</h2><p>Bewertet einen Laden, dann steht er hier.</p><a class="knopf" href="#/bewerten">Döner bewerten</a></section>', null);
  } else ansicht = ROUTEN[route](app, kontext, ...teile);
  scrollTo(0, 0);
}

function startFehler(text) {
  app.innerHTML = '<section class="karte leer"><h1>Das hat nicht geklappt</h1><p role="alert"></p><button class="knopf">Noch einmal versuchen</button></section>';
  app.querySelector('p').textContent = text;
  app.querySelector('button').addEventListener('click', () => location.reload());
}
/** Passwort geändert oder Sitzung abgelaufen: Anmeldung über die Ansicht legen, damit Eingaben darunter bleiben. */
function neuAnmelden() {
  if (document.querySelector('.neu-anmelden')) return;
  const dialog = document.createElement('dialog'); dialog.className = 'neu-anmelden';
  dialog.addEventListener('cancel', e => e.preventDefault());
  document.body.append(dialog); dialog.showModal();
  zeigeAnmeldung(dialog, store, () => { document.body.append(hinweisFeld); dialog.remove(); });
}

async function start() {
  store = await createStore();
  store.onFehler(e => { if (daten) hinweis(e.message); else startFehler(e.message); });
  store.onAbgemeldet(neuAnmelden);
  leisteZeigen();
  if (!(await store.angemeldet())) await new Promise(fertig => zeigeAnmeldung(app, store, fertig));
  let gesehen = null;
  store.abonnieren(neu => {
    const erstes = !daten;
    daten = neu;
    // Auf einem anderen Gerät gelöscht: neu fragen, wer hier isst.
    const ich = ichLesen(), da = !!ich && neu.personen.some(p => p.id === ich.id);
    if (ich && !da && (gesehen === ich.id || (erstes && neu.personen.length))) { try { localStorage.removeItem(merkplatz()); } catch { /* fragt dann beim nächsten Start */ } gesehen = null; zeige(); return; }
    if (da) gesehen = ich.id;
    if (erstes) zeige(); else { links?.update(); ansicht?.update?.(); }
  });
}

addEventListener('hashchange', zeige); breit.addEventListener('change', zeige);
addEventListener('online', leisteZeigen); addEventListener('offline', leisteZeigen);
if (navigator.serviceWorker) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  let benutzt = false;
  for (const art of ['pointerdown', 'keydown']) addEventListener(art, () => { benutzt = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data !== 'neue-fassung') return;
    if (benutzt) hinweis('Es gibt eine neue Fassung. Du siehst sie beim nächsten Öffnen.'); else location.reload();
  });
}
start().catch(e => startFehler(e.message));
