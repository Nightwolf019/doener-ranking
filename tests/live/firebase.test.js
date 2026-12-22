// Zwei Geräte gegen die echten Firebase-Emulatoren, über die Oberfläche bedient.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { starten, setze, alle } from '../e2e/hilfe.js';

const PROJEKT = 'demo-doener', PW = 'extrascharf';
const KONTO = { email: 'gruppe@doener-ranking.example' };
const config = `export const firebaseConfig={apiKey:'demo',projectId:'${PROJEKT}',appId:'1:1:web:1'};export const emulator=true;`;
let t;
before(async () => {
  const kopf = { 'content-type': 'application/json', authorization: 'Bearer owner' };
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJEKT}/accounts`, { method: 'DELETE', headers: kopf });
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJEKT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJEKT}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: readFileSync('firestore.rules', 'utf8') }] } }) });
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'gruppe@doener-ranking.example', password: PW }) });
  assert.ok(r.ok);
  t = await starten();
  // Gleiche Richtlinie wie echt, nur zusätzlich mit den Adressen der Emulatoren
  t.ersatz.set('/index.html', readFileSync('index.html', 'utf8').replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080"));
});
after(() => t.ende());

async function geraet(name) {
  const s = await t.seite({ config }); await s.goto(t.url);
  await s.getByLabel('Gruppenpasswort').fill('falsch1'); await s.getByRole('button', { name: 'Aufmachen' }).click();
  await s.getByText('Falsches Passwort.').waitFor();
  await s.getByLabel('Gruppenpasswort').fill(PW); await s.getByRole('button', { name: 'Aufmachen' }).click();
  await s.getByLabel('Dein Name').fill(name); await s.getByRole('button', { name: 'Los geht’s' }).click();
  await s.getByRole('heading', { name: 'Rangliste' }).waitFor();
  return s;
}
const bewerten = async (s, laden, n) => {
  await s.goto(t.url + '#/'); await s.getByRole('heading', { name: 'Rangliste' }).waitFor(); await s.goto(t.url + '#/bewerten'); await s.getByLabel('Welcher Laden?').selectOption({ label: laden });
  await setze(s, alle(n)); await s.getByRole('button', { name: 'Bewertung speichern' }).click(); await s.locator('.stempel').waitFor();
};

test('live zwischen zwei Geräten, gleichzeitig, offline und nach Neuladen', async () => {
  const a = await geraet('Öz'), b = await geraet('Kim');
  await a.goto(t.url + '#/bewerten'); await a.getByLabel('Welcher Laden?').selectOption({ label: '+ Neuer Laden' });
  await a.getByLabel('Name des Ladens').fill('Livegrill'); await setze(a, alle(6)); await a.getByLabel('Was hat’s gekostet?').fill('5');
  await a.getByRole('button', { name: 'Bewertung speichern' }).click(); await a.locator('.stempel', { hasText: '6,0' }).waitFor();
  await b.locator('[data-laden]', { hasText: /Livegrill.*Es fehlt noch eine Bewertung/s }).waitFor(); // erscheint ohne Neuladen, mit einem Bewerter noch ohne Note

  await Promise.all([bewerten(a, 'Livegrill', 10), bewerten(b, 'Livegrill', 10)]);
  await b.goto(t.url + '#/'); await b.locator('[data-laden]', { hasText: '10,0' }).waitFor(); // je Person der letzte Besuch: 10 und 10; fehlte eine, gäbe es keine Note oder 8,0

  await b.context().setOffline(true);
  await bewerten(b, 'Livegrill', 4); // hängt nicht
  await b.goto(t.url + '#/').catch(() => {}); await b.locator('[data-laden]', { hasText: '7,0' }).waitFor();
  await b.context().setOffline(false);
  await a.goto(t.url + '#/'); await a.locator('[data-laden]', { hasText: '7,0' }).waitFor({ timeout: 25000 });

  await a.reload(); await a.locator('[data-laden]', { hasText: '7,0' }).waitFor();
  assert.deepEqual(t.fehler, []);
});

const regeln = inhalt => fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJEKT}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: inhalt }] } }) });
test('Sitzung läuft ab: Anmeldung erscheint, abgelehnte Bewertung wird nachgereicht', async () => {
  const s = await geraet('Uwe');
  await s.goto(t.url + '#/bewerten'); await s.getByLabel('Welcher Laden?').selectOption({ label: '+ Neuer Laden' });
  await s.getByLabel('Name des Ladens').fill('Nachreichgrill'); await setze(s, alle(8));
  await s.evaluate(() => window.abmeldenFuerTest());
  await s.getByLabel('Gruppenpasswort').waitFor();
  assert.equal(await s.locator('#ladenname').inputValue(), 'Nachreichgrill'); // Eingaben bleiben
  await s.getByLabel('Gruppenpasswort').fill(PW); await s.getByRole('button', { name: 'Aufmachen' }).click();
  await s.getByLabel('Gruppenpasswort').waitFor({ state: 'detached' });
  await regeln("rules_version='2';service cloud.firestore{match /databases/{d}/documents{match /{x=**}{allow read:if true;allow write:if false;}}}");
  await s.getByRole('button', { name: 'Bewertung speichern' }).click(); await s.getByText('auf diesem Gerät aufgehoben').waitFor();
  await regeln(readFileSync('firestore.rules', 'utf8'));
  await s.goto(t.url + '#/'); await s.reload();
  await s.locator('[data-laden]', { hasText: /Nachreichgrill.*Es fehlt noch eine Bewertung/s }).waitFor({ timeout: 15000 });
});
test('hängende Kontoprüfung bremst den Start nicht; verweigertes Lesen zeigt bleibenden Fehler', async () => {
  const s = await geraet('Eva');
  await s.route('**/accounts:lookup**', () => {}); const t0 = Date.now();
  await s.reload(); await s.getByRole('heading', { name: 'Rangliste' }).waitFor({ timeout: 12000 });
  assert.ok(Date.now() - t0 < 9000, Date.now() - t0 + ' ms');
  const z = await t.seite({ config }); await z.goto(t.url);
  await regeln("rules_version='2';service cloud.firestore{match /databases/{d}/documents{match /{x=**}{allow read,write:if false;}}}");
  await z.getByLabel('Gruppenpasswort').fill(PW); await z.getByRole('button', { name: 'Aufmachen' }).click();
  await z.getByRole('button', { name: 'Noch einmal versuchen' }).waitFor();
  await regeln(readFileSync('firestore.rules', 'utf8'));
});
test('Yufka vegetarisch ohne Soße kommt an; gelöschte Person wird auf ihrem Gerät neu gefragt', async () => {
  const a = await geraet('Ada'), b = await geraet('Ben');
  await a.goto(t.url + '#/bewerten'); await a.getByLabel('Welcher Laden?').selectOption({ label: '+ Neuer Laden' }); await a.getByLabel('Name des Ladens').fill('Yufkahaus');
  await setze(a, alle(8)); await a.getByRole('radio', { name: 'Yufka' }).check(); await a.getByRole('radio', { name: 'Vegetarisch' }).check(); await a.getByRole('button', { name: 'Ohne Soße' }).click();
  await a.getByRole('button', { name: 'Bewertung speichern' }).click(); await a.locator('.stempel', { hasText: '8,0' }).waitFor();
  await b.locator('[data-laden]', { hasText: /Yufkahaus.*Es fehlt noch eine Bewertung/s }).waitFor();
  b.on('dialog', d => d.accept()); await b.goto(t.url + '#/ich'); await b.getByText('Person entfernen').click(); await b.getByLabel('Wen?').selectOption({ label: 'Ada' }); await b.getByRole('button', { name: 'Person löschen' }).click();
  await a.getByText('Wer bist du?').waitFor();
});
