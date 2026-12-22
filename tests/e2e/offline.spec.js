import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { starten } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
test('startet ohne Netz und zeigt neue Fassungen', async () => {
  const s = await t.seite({ serviceWorkers: 'allow' }); await s.goto(t.url);
  await s.evaluate(() => navigator.serviceWorker.ready); await s.getByLabel('Dein Name').waitFor();
  t.ersatz.set('/index.html', readFileSync('index.html', 'utf8').replace('<title>Döner-Ranking', '<title>Neue Fassung'));
  await s.reload(); await s.waitForFunction(() => document.title === 'Neue Fassung'); // lädt von selbst neu
  await s.getByLabel('Dein Name').waitFor();
  t.server.close(); t.server.closeAllConnections();
  await s.reload(); await s.getByLabel('Dein Name').waitFor(); assert.equal(await s.title(), 'Neue Fassung');
});
test('hängendes Netz bremst den Start nicht', async () => {
  const u = await starten(); const s = await u.seite({ serviceWorkers: 'allow' }); await s.goto(u.url);
  await s.evaluate(() => navigator.serviceWorker.ready); await s.reload(); await s.getByLabel('Dein Name').waitFor();
  u.server.removeAllListeners('request'); u.server.on('request', () => {}); // nimmt an, antwortet nie
  const t0 = Date.now(); await s.reload({ waitUntil: 'commit' }); await s.getByLabel('Dein Name').waitFor();
  assert.ok(Date.now() - t0 < 3000, Date.now() - t0 + ' ms'); await u.ende();
});
test('alle Dateien der App liegen im Offline-Vorrat und existieren', async () => {
  const liste = JSON.parse(readFileSync('sw.js', 'utf8').match(/const DATEIEN = (\[[^\]]+\])/)[1].replaceAll("'", '"').replace(/,\s*\]/, ']'));
  for (const d of liste) assert.ok(d === './' || existsSync(d), d);
  const { readdirSync } = await import('node:fs');
  for (const d of readdirSync('js', { recursive: true }).filter(d => d.endsWith('.js'))) assert.ok(liste.includes('js/' + d.replaceAll('\\', '/')), d);
});
