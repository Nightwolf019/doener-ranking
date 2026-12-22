import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, posix } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

export async function starten() {
  // Pfad -> Text, um im Test eine neue Version auszuliefern. Ohne eigene Angabe laufen Tests als Vorschau, nie gegen das echte Firebase.
  const ersatz = new Map([['/js/config.js', 'export const firebaseConfig = null;']]);
  const server = http.createServer(async (anfrage, antwort) => {
    let pfad = posix.normalize(decodeURIComponent(new URL(anfrage.url, 'http://x').pathname));
    if (pfad.endsWith('/')) pfad += 'index.html';
    try {
      const inhalt = ersatz.get(pfad) ?? await readFile(join(process.cwd(), pfad));
      antwort.writeHead(200, { 'content-type': TYP[extname(pfad)] ?? 'text/plain' }).end(inhalt);
    } catch { antwort.writeHead(404).end(); }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ channel: process.env.BROWSER_KANAL }); // z. B. chrome, wenn Playwright keinen eigenen Browser hat
  const url = `http://127.0.0.1:${server.address().port}/`;
  const fehler = [];
  return {
    browser, url, fehler, ersatz, server,
    async seite({ config, ...optionen } = {}) {
      const kontext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', serviceWorkers: 'block', reducedMotion: 'reduce', ...optionen });
      if (config) await kontext.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: config }));
      const seite = await kontext.newPage();
      seite.setDefaultTimeout(Number(process.env.ZEITLIMIT ?? 8000));
      seite.on('pageerror', e => fehler.push(String(e)));
      seite.on('console', m => { if (/Content Security Policy/i.test(m.text())) fehler.push(m.text()); });
      return seite;
    },
    async ende() { await browser.close(); server.closeAllConnections(); server.close(); },
  };
}

export async function alsPerson(seite, url, name = 'Testi') {
  await seite.goto(url);
  await seite.getByLabel('Dein Name').fill(name);
  await seite.getByRole('button', { name: 'Los geht’s' }).click();
  await seite.getByRole('heading', { name: 'Rangliste' }).waitFor();
}
export async function setze(seite, werte) {
  for (const [name, wert] of Object.entries(werte)) await seite.getByLabel(name, { exact: true }).fill(String(wert));
}
export const ALLE = ['Brot', 'Fleisch', 'Soße', 'Salat', 'Preis-Leistung', 'Service', 'Wiederkommen-Drang'];
export const alle = n => Object.fromEntries(ALLE.map(k => [k, n]));
/** Legt Bewertungen an der Oberfläche vorbei an, wie von einem anderen Gerät. */
export const fremde = (seite, liste) => seite.evaluate(async liste => {
  const { storeLokal } = await import('./js/store-lokal.js'), { KATEGORIEN } = await import('./js/logik.js'), st = storeLokal(localStorage);
  liste.forEach(({ note = 7, ...b }, i) => st.bewertungSpeichern({ id: 'fremd' + i + b.ladenId + b.personId, gericht: 'Döner', veggie: false, preis: null, datum: '2026-12-20', kommentar: '', erstellt: i, werte: Object.fromEntries(KATEGORIEN.map(k => [k.id, note])), ...b }));
  dispatchEvent(new StorageEvent('storage', { key: 'doener-vorschau-v1' }));
}, liste);
