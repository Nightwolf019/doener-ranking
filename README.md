# Döner-Ranking

Wir bewerten jeden Dönerladen, den wir besuchen, und die Rangliste entscheidet. Läuft als Webseite auf dem Handy, auch ohne Netz.

- **Kategorien (1–10):** Brot, Fleisch (zählt doppelt), Soße, Salat, Preis-Leistung, Service, Dönermann-Aura, Nachbeben, Wiederkommen-Drang
- **Note:** Schnitt aller Kategorien, Fleisch zählt doppelt. Soße und Salat kann man weglassen, dann zählen sie nicht mit.
- **Rangliste:** Der Dönerspieß zeigt die besten 8 Läden, oben hängt Platz 1. Je Person zählt der letzte Besuch. Eine Note gibt es ab zwei Bewertern, vorher steht der Laden unter „Noch dünn belegt“.
- **Was gab’s:** Döner, Yufka, Lahmacun … oder ein eigener Eintrag, mit Fleisch oder vegetarisch. Danach lässt sich die Rangliste filtern.
- **Verdeckt:** Was die anderen gegeben haben, sieht man erst nach der eigenen Bewertung (nur in der Anzeige, kein technischer Schutz).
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
   Diese Angaben sind kein Geheimnis und müssen im Repo stehen, sonst findet die Seite eure Datenbank nicht (siehe „Sicherheit“).
6. **Absichern** (zwei Einstellungen, bitte nicht auslassen):
   - **Authentication → Settings → User actions:** „Create (sign-up)“ und „Delete“ ausschalten. Dann kann niemand Fremdes Konten anlegen und niemand das Gruppenkonto löschen.
   - [Google Cloud Console → APIs & Dienste → Anmeldedaten](https://console.cloud.google.com/apis/credentials), „Browser key“ öffnen: bei Anwendungseinschränkungen **Websites** wählen und `https://DEIN-NAME.github.io/*` eintragen. Bei API-Einschränkungen nur **Identity Toolkit API**, **Token Service API** und **Cloud Firestore API** erlauben.

Danach den Link und das Passwort an die Gruppe schicken. Jeder wählt einmal Namen und Avatar.

## Sicherheit
- **Der Firebase-`apiKey` ist kein Passwort.** Er sagt nur, welches Projekt gemeint ist, und jeder Browser lädt ihn mit. In `.gitignore` würde er die Seite lahmlegen, ohne etwas zu schützen. Meldet GitHub ihn als „Secret“, ist das bei diesem Schlüssel erwartbar.
- **Geschützt sind die Daten durch** das Gruppenpasswort und die Regeln in `firestore.rules`. Ein Passwort aus mehreren zufälligen Wörtern ist hier der wichtigste Schutz, denn die Adresse des Gruppenkontos ist öffentlich.
- **Nie ins Repo:** das Gruppenpasswort und Dienstkonto-Dateien (`…firebase-adminsdk….json`, enthält `private_key`). Letztere braucht die App nicht. `.gitignore` fängt die üblichen Dateinamen ab.
- **Passwort weitergegeben oder jemand steigt aus?** In Firebase unter Authentication → Users das Passwort ändern. Alle anderen melden sich einmal neu an.

**Gut zu wissen:** Innerhalb der Gruppe gilt Vertrauen. Wer das Passwort hat, kann technisch auch fremde Einträge ändern.

## Entwickeln
```bash
npm install
npx http-server .        # oder ein anderer kleiner Webserver
npm test                 # Rechenlogik und Speicher
npm run test:e2e         # Oberfläche, braucht zusätzlich Playwright mit Chromium (oder BROWSER_KANAL=chrome)
npm run test:live        # Regeln und Live-Abgleich gegen die Firebase-Emulatoren (Java 21)
npm run vendor           # vendor/firebase.js nach einem Firebase-Update neu bauen
```
Neue Dateien unter `js/` in `sw.js` eintragen, sonst fehlen sie offline.

Schriften: Bowlby One und Rubik, SIL Open Font License (`schrift/LICENSE.txt`).
