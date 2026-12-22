# Döner-Ranking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine GitHub-Pages-Seite, auf der eine Freundesgruppe Dönerläden bewertet und live rankt.

**Architecture:** Statische ES-Module ohne Build. Reine Rechenlogik ist vom Rendern getrennt. Alle Ansichten nutzen eine Store-Schnittstelle mit zwei Umsetzungen: Firestore und localStorage (Vorschau).

**Tech Stack:** Vanilla JS, SVG, CSS, Web Animations API, Firebase Auth + Firestore (npm `firebase`, mit esbuild gebündelt), `node:test`, Playwright, Firestore-Emulator.

**Spec:** `docs/superpowers/specs/2026-12-22-doener-ranking-design.md`

## Global Constraints
- Oberfläche auf Deutsch, Zahlen mit Komma (`8,4`), Daten als `22.12.2026`.
- Keine Anfragen an fremde Hosts außer Firebase; keine externen Schriften oder Bilder.
- Bedienbar ab 360 px Breite, Tippflächen mindestens 44 px, hell und dunkel.
- `prefers-reduced-motion`: Endzustand sofort zeigen, kein Konfetti.
- Nutzertexte nur über `textContent` oder `esc()` ausgeben.
- Gruppenkonto: `gruppe@doener-ranking.example`.

## Review Focus
1. Zwei Personen speichern gleichzeitig: beide Bewertungen bleiben erhalten (Task 2).
2. Speichern ohne Netz: Bewertung erscheint sofort und wird später übertragen; die Oberfläche hängt nicht (Task 2).
3. `<img onerror>` oder sehr langer Text als Ladenname: erscheint als Text, Layout bleibt heil (Task 3).
4. Laden ohne Bewertung: Anzeige „Noch keine Note“, kein `NaN`, nicht auf dem Podest (Task 1).
5. Doppeltes Tippen auf „Speichern“: genau eine Bewertung (Task 4).

---

### Task 1: Rechenlogik
**Files:** Create `js/logik.js`, `package.json`; Test `tests/logik.test.js`

**Produces:**
- `KATEGORIEN: {id, name, gewicht, frage}[]`, IDs `brot fleisch sosse salat preis service aura nachbeben wieder`
- `preisLesen(text) -> number|null|NaN` (`7,50` und `7.50` ergeben 7.5; leer ergibt null; Unsinn, 0 oder über 100 ergibt NaN)
- `note(werte) -> number`
- `rangliste(laeden, bewertungen) -> {laden, note: number|null, anzahl, preis: number|null, platz: number|null}[]` (`preis` = Durchschnittspreis)
- `profile(bewertungen) -> {personId, werte}[]`
- `memberId(name) -> string`; `esc(text) -> string`; `zahl(n) -> string`
- Bewertung: `{id, ladenId, personId, werte, preis: number|null, datum: 'YYYY-MM-DD', kommentar, erstellt}`

- [ ] Tests schreiben: alle Werte 5 ergibt 5; Fleisch 10 und sonst 1 ergibt `28/10 = 2,8`; Laden ohne Bewertung hat `note === null`, `platz === null` und steht hinten; Gleichstand nach Anzahl, dann Name; `memberId(' Öz ') === memberId('öz')`; `zahl(8.44) === '8,4'`; `esc('<b>') === '&lt;b&gt;'`
- [ ] `node --test tests/logik.test.js` schlägt fehl; umsetzen; Test läuft durch; Commit

### Task 2: Speicher und Zugriffsregeln
**Files:** Create `js/config.js` (exportiert `firebaseConfig = null`), `js/store.js`, `js/store-lokal.js`, `js/store-firebase.js`, `vendor/firebase.js`, `tools/vendor-entry.js`, `firestore.rules`, `firebase.json`; Test `tests/store.test.js`, `tests/regeln.test.js`

**Produces:** `createStore() -> Store` mit `modus: 'live'|'vorschau'`, `anmelden(passwort)`, `angemeldet() -> Promise<boolean>`, `abonnieren(cb({personen, laeden, bewertungen})) -> stop`, `personSpeichern`, `ladenSpeichern`, `bewertungSpeichern`, `bewertungLoeschen(id)`. IDs entstehen auf dem Gerät. Schreibaufrufe warten nicht auf den Server; spätere Fehler gehen an `store.onFehler(cb)`.

Sammlungen: `personen/{memberId}`, `laeden/{id}`, `bewertungen/{id}`. Firestore mit `persistentLocalCache`.

- [ ] Regeltests gegen den Emulator: ohne Anmeldung und mit fremder Adresse abgelehnt; Gruppenkonto darf lesen und schreiben; Wert 11, Preis -1, Ladenname über 60 oder Kommentar über 500 Zeichen abgelehnt
- [ ] Storetests: zwei gleichzeitige Bewertungen bleiben beide; Speichern ohne Netz kommt sofort über `abonnieren` an
- [ ] Umsetzen, Tests laufen durch, Commit

### Task 3: Grundgerüst, Anmeldung, Rangliste
**Files:** Create `index.html`, `css/stil.css`, `js/app.js`, `js/ansichten/start.js`, `js/ansichten/rangliste.js`, `js/grafik/spiess.js`, `.nojekyll`; Test `tests/e2e/rangliste.spec.js`

**Produces:** Hash-Routen `#/`, `#/bewerten/:ladenId?`, `#/laden/:id`, `#/rad`; jede Ansicht exportiert `zeige(ziel, {store, daten, ich}) -> {update(daten), ende()}`; `spiessSvg(platz, note) -> string`

- [ ] E2E-Tests: Anmelden, Name wählen, nach Neuladen weiter angemeldet; falsches Passwort zeigt „Falsches Passwort“; neue Bewertung ändert die Reihenfolge ohne Neuladen; `<img src=x onerror=…>` erscheint als Text; bei 360 px kein seitliches Scrollen
- [ ] Umsetzen (Platzwechsel mit FLIP), Tests laufen durch, Screenshots hell und dunkel prüfen, Commit

### Task 4: Bewerten mit lebendigem Döner
**Files:** Create `js/ansichten/bewerten.js`, `js/grafik/doener.js`, `js/grafik/konfetti.js`; Test `tests/e2e/bewerten.spec.js`

**Produces:** `doener(ziel) -> {setze(id, wert)}`; `konfetti(ziel)`

Wirkung: Brot = Bräune und Röstspuren, Fleisch = Menge, Soße = Tropfen, Salat = Blätter, Preis = Münzen, Service = Serviette und Tablett, Aura = Leuchten, Nachbeben = Wackeln, Wiederkommen = Herzen.

- [ ] E2E-Tests: Laden anlegen und bewerten; Preisfeld nimmt `7,50` an und meldet Unsinn; Stempel zeigt die berechnete Note; Konfetti bei 9,0, nicht bei 8,9; doppeltes Tippen speichert einmal; eigene Bewertung ändern und löschen; Regler per Tastatur bedienbar
- [ ] Umsetzen, Tests laufen durch, Screenshots bei Wert 1, 5 und 10 prüfen, Commit

### Task 5: Ladenseite und Dönerrad
**Files:** Create `js/ansichten/laden.js`, `js/ansichten/rad.js`, `js/grafik/netz.js`; Test `tests/e2e/laden-rad.spec.js`

**Produces:** `netzSvg(profile, personen) -> string`; `radZiel(anzahl, zufall) -> {index, winkel}`

- [ ] Tests: eine Fläche je Person; Preis, Datum und Kommentar sichtbar; Zeiger des Rads steht auf dem genannten Laden; Rad mit 0 Läden zeigt einen Hinweis, mit 1 Laden diesen
- [ ] Umsetzen, Tests laufen durch, Screenshots prüfen, Commit

### Task 6: Offline-Start, Anleitung, Veröffentlichung
**Files:** Create `sw.js`, `manifest.webmanifest`, `icon.svg`, `README.md`; Test `tests/e2e/offline.spec.js`

- [ ] Test: nach dem ersten Besuch startet die Seite ohne Netz; eine neue Version erscheint spätestens beim zweiten Öffnen
- [ ] README mit Schritten: Firebase-Projekt, Anmeldung per E-Mail/Passwort, Gruppenkonto, Firestore, Regeln einfügen, Konfiguration in `js/config.js`, Pages einschalten
- [ ] Alle Tests laufen durch, unabhängige Schlussprüfung, Push, Pages-Adresse prüfen
