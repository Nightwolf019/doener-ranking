// Hält die App auf dem Gerät vor. Netz zuerst, damit neue Fassungen sofort ankommen;
// ohne oder bei sehr langsamem Netz gilt die gespeicherte Kopie.
const LAGER = 'doener-ranking-v1';
const DATEIEN = ['./', 'css/stil.css', 'schrift/bowlby-one.woff2', 'schrift/rubik.woff2', 'icon.svg', 'manifest.webmanifest', 'vendor/firebase.js',
  'js/app.js', 'js/beispiele.js', 'js/config.js', 'js/config-lesen.js', 'js/logik.js', 'js/store.js', 'js/store-lokal.js', 'js/store-firebase.js',
  'js/ansichten/start.js', 'js/ansichten/rangliste.js', 'js/ansichten/bewerten.js', 'js/ansichten/laden.js', 'js/ansichten/rad.js',
  'js/grafik/spiess.js', 'js/grafik/doener.js', 'js/grafik/konfetti.js', 'js/grafik/netz.js'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(LAGER).then(l => l.addAll(DATEIEN.map(d => new Request(d, { cache: 'no-cache' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const schluessel = e.request.mode === 'navigate' ? self.registration.scope : url.origin + url.pathname;
  const netz = fetch(url.origin + url.pathname, { cache: 'no-cache' }).then(async antwort => {
    if (antwort.ok) { const kopie = antwort.clone(); try { await (await caches.open(LAGER)).put(schluessel, kopie); } catch { /* Speicher voll */ } }
    return antwort;
  });
  e.waitUntil(netz.catch(() => {}));
  e.respondWith((async () => {
    const kopie = await caches.open(LAGER).then(l => l.match(schluessel)).catch(() => null);
    if (!kopie) return netz;
    const warten = new Promise(ok => setTimeout(ok, 4000, kopie));
    return Promise.race([netz.then(a => a.ok ? a : kopie, () => kopie), warten]);
  })());
});
