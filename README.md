# Döner-Ranking

Wir bewerten jeden Dönerladen, den wir besuchen, und die Rangliste entscheidet. Läuft als Webseite auf dem Handy, auch ohne Netz.

- **Kategorien (1–10):** Brot, Fleisch (zählt doppelt), Soße, Salat, Preis-Leistung, Service, Dönermann-Aura, Nachbeben, Wiederkommen-Drang
- **Note:** (2 × Fleisch + alle anderen) ÷ 10. Ein Laden bekommt den Schnitt aller Bewertungen.
- **Was gab’s:** Döner, Dürüm, Lahmacun … oder ein eigener Eintrag
- **Ladensuche:** Beim Tippen kommen Vorschläge mit Adresse aus OpenStreetMap (Dienst: photon.komoot.io, kostenlos und ohne Konto). Dorthin gehen der getippte Name und, falls erlaubt, der grobe Standort.
- **Preis:** eigenes Feld je Besuch, die Rangliste zeigt den Durchschnitt.

Ohne Firebase läuft die Seite als **Vorschau** mit Beispieldaten, die nur auf dem jeweiligen Gerät liegen.

## Einrichten

### Seite veröffentlichen
Im Repo **Settings → Pages**: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`, **Save**. Nach ein, zwei Minuten steht die Adresse dort oben. Kostenlos geht das nur mit einem öffentlichen Repo.

### Firebase anschließen (einmalig, kostenlos)
1. Auf [console.firebase.google.com](https://console.firebase.google.com) ein Projekt anlegen. Google Analytics kannst du abschalten.
2. **Authentication → Los geht’s → E-Mail/Passwort** aktivieren (nicht „E-Mail-Link“).
3. Unter **Authentication → Users → Nutzer hinzufügen** genau dieses Konto anlegen:
   - E-Mail: `gruppe@doener-ranking.example`
   - Passwort: euer Gruppenpasswort. Nimm ein langes, das sich nicht erraten lässt.
4. **Firestore Database → Datenbank erstellen**, Standort z. B. `europe-west3` (Frankfurt), Produktionsmodus. Danach im Reiter **Regeln** alles durch den Inhalt von [`firestore.rules`](firestore.rules) ersetzen und **veröffentlichen**.
5. **Projekteinstellungen → Meine Apps → Web (`</>`)**: App registrieren. Aus dem angezeigten Code den Teil `{ apiKey: …, appId: … }` in [`js/config.js`](js/config.js) anstelle von `null` einsetzen:
   ```js
   export const firebaseConfig = {
     apiKey: "…", authDomain: "…", projectId: "…", storageBucket: "…", messagingSenderId: "…", appId: "…"
   };
   ```
   Diese Angaben dürfen öffentlich sein. Den Schutz übernehmen Gruppenpasswort und Regeln. **Das Gruppenpasswort gehört nie ins Repo.**

Danach den Link und das Passwort an die Gruppe schicken. Jeder wählt einmal Namen und Avatar.

**Gut zu wissen:** Innerhalb der Gruppe gilt Vertrauen. Wer das Passwort hat, kann technisch auch fremde Einträge ändern.

## Entwickeln
```bash
npm install
npx http-server .        # oder ein anderer kleiner Webserver
npm test                 # Rechenlogik und Speicher
npm run test:e2e         # Oberfläche, braucht zusätzlich Playwright mit Chromium
npm run test:live        # Regeln und Live-Abgleich gegen die Firebase-Emulatoren (Java 21)
npm run vendor           # vendor/firebase.js nach einem Firebase-Update neu bauen
```
Neue Dateien unter `js/` in `sw.js` eintragen, sonst fehlen sie offline.

Schriften: Bowlby One und Rubik, SIL Open Font License (`schrift/LICENSE.txt`).
