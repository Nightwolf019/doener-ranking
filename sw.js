// Die App startet immer aus einem vollständigen Vorrat auf dem Gerät, also auch bei hängendem Netz.
// Im Hintergrund wird jede Datei mit dem Server verglichen; hat sich etwas geändert, entsteht ein
// neuer Vorrat als Ganzes, damit nie alte und neue Dateien gemischt laufen.
const NAME = 'doener-ranking-';
const DATEIEN = ['./', 'css/stil.css', 'schrift/bowlby-one.woff2', 'schrift/rubik.woff2', 'icon.svg', 'manifest.webmanifest', 'vendor/firebase.js',
  'js/app.js', 'js/beispiele.js', 'js/config.js', 'js/config-lesen.js', 'js/logik.js', 'js/orte.js', 'js/store.js', 'js/store-lokal.js', 'js/store-firebase.js',
  'js/ansichten/start.js', 'js/ansichten/rangliste.js', 'js/ansichten/bewerten.js', 'js/ansichten/laden.js', 'js/ansichten/ortssuche.js', 'js/ansichten/rad.js',
  'js/grafik/spiess.js', 'js/grafik/grill.js', 'js/grafik/doener.js', 'js/grafik/konfetti.js', 'js/grafik/netz.js'];
const adresse = d => new URL(d, self.registration.scope).href;
const FERTIG = 'fertig';
const seiten = new Map(); // Seite -> Vorrat, mit dem sie gestartet ist

async function neuesterVorrat() {
  const namen = (await caches.keys()).filter(n => n.startsWith(NAME)).sort().reverse();
  for (const n of namen) if (await (await caches.open(n)).match(adresse(FERTIG))) return n;
  return null;
}
async function gleich(a, b) {
  if (!a) return false;
  const [x, y] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()].map(p => p.then(t => new Uint8Array(t))));
  return x.length === y.length && x.every((n, i) => n === y[i]);
}
/** Holt alles frisch; gibt true zurück, wenn ein neuer Vorrat entstanden ist. */
async function auffrischen() {
  const antworten = await Promise.all(DATEIEN.map(async d => {
    const a = await fetch(adresse(d), { cache: 'no-cache' });
    if (!a.ok) throw new Error(d + ': HTTP ' + a.status);
    return a;
  }));
  const alt = await neuesterVorrat(), altesLager = alt && await caches.open(alt);
  const unveraendert = altesLager && (await Promise.all(DATEIEN.map(async (d, i) => gleich(await altesLager.match(adresse(d)), antworten[i].clone())))).every(Boolean);
  if (unveraendert) return false;
  const name = NAME + Date.now(), lager = await caches.open(name);
  await Promise.all(DATEIEN.map((d, i) => lager.put(adresse(d), antworten[i])));
  await lager.put(adresse(FERTIG), new Response('ja'));
  for (const n of await caches.keys()) if (n.startsWith(NAME) && n !== name && n !== alt) await caches.delete(n); // der vorige bleibt für offene Seiten
  return !!alt;
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(auffrischen()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), start = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const pfad = start ? self.registration.scope : url.origin + url.pathname;
  e.respondWith((async () => {
    let name = !start && seiten.get(e.clientId);
    if (!name) { name = await neuesterVorrat(); if (name) seiten.set(start ? e.resultingClientId : e.clientId, name); }
    return (name && await (await caches.open(name)).match(pfad)) || fetch(e.request);
  })());
  if (start) e.waitUntil(auffrischen().then(async neu => {
    if (neu) (await self.clients.get(e.resultingClientId))?.postMessage('neue-fassung');
  }).catch(() => {}));
});
