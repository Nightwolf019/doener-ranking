import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { starten } from './hilfe.js';

let t; before(async () => { t = await starten(); }); after(() => t.ende());
test('startet ohne Netz und zeigt neue Fassungen', async () => {
  const s = await t.seite({ serviceWorkers: 'allow' }); await s.goto(t.url);
  await s.evaluate(() => navigator.serviceWorker.ready); await s.getByLabel('Dein Name').waitFor();
  t.ersatz.set('/index.html', readFileSync('index.html', 'utf8').replace('<title>Döner-Ranking', '<title>Neue Fassung'));
  await s.reload(); if (await s.title() !== 'Neue Fassung') await s.reload();
  assert.equal(await s.title(), 'Neue Fassung');
  t.server.close(); t.server.closeAllConnections();
  await s.reload(); await s.getByLabel('Dein Name').waitFor(); assert.equal(await s.title(), 'Neue Fassung');
});
test('alle Dateien der App liegen im Offline-Vorrat und existieren', async () => {
  const liste = JSON.parse(readFileSync('sw.js', 'utf8').match(/const DATEIEN = (\[[^\]]+\])/)[1].replaceAll("'", '"').replace(/,\s*\]/, ']'));
  for (const d of liste) assert.ok(d === './' || existsSync(d), d);
  const { readdirSync } = await import('node:fs');
  for (const d of readdirSync('js', { recursive: true }).filter(d => d.endsWith('.js'))) assert.ok(liste.includes('js/' + d), d);
});
