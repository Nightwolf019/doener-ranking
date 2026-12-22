# Döner-Ranking – Entwurf

Status: Ansatz und Entwurf am 22.12.2026 im Chat freigegeben („Live mit Firebase“).
Änderung vom selben Tag auf Wunsch: Kleckerfaktor gestrichen, Service ergänzt, eigenes Preisfeld.
Mit † markierte Punkte sind Festlegungen von Claude, die dort noch nicht genannt waren.

## Ergänzung „Der Spieß“ (22.12.2026)
Ersetzt die Punkte weiter unten, wo sie sich widersprechen:
- Ein großer Spieß mit bis zu 8 Schichten ersetzt das Podest (`js/grafik/grill.js`, Canvas; die Beschriftung sind echte Links).
- Je Person zählt der letzte Besuch, Note ab zwei Bewertern. Soße und Salat dürfen fehlen (`null`).
- Regler starten leer, jede Kategorie muss gesetzt werden.
- „Dürüm“ heißt „Yufka“, dazu `veggie` (ja/nein) und Filter über dem Spieß.
- Einzelwerte und Kommentare erst nach der eigenen Bewertung.
- Löschen einer Bewertung mit „Rückgängig“; ein Laden oder eine Person nimmt die Bewertungen mit.
- Immer dunkel. Ab 1000 px Breite steht der Spieß links, die Ansicht rechts.

## Zweck
Eine Webseite auf GitHub Pages, auf der eine Freundesgruppe besuchte Dönerläden bewertet
und live eine gemeinsame Rangliste sieht. Deutsch, fürs Handy gestaltet, verspielt, mit
eigenen Grafiken und Animationen.

**Nicht in Version 1:** Fotos, Karte, mehrere Gruppen, persönliche Konten.
**Darf nicht passieren:** Freunde müssen ein Konto anlegen; Bewertungen gehen verloren;
Animationen stehen beim Eintragen im Weg.

## Ansätze
| Ansatz | Für | Gegen |
|---|---|---|
| **Firebase live (gewählt)** | sofort bei allen sichtbar, kostenloser Tarif, nur Gruppenpasswort | einmalige Einrichtung |
| Per Link teilen | keine Einrichtung | lückenhaft, Handarbeit |

## Verhalten
- **Start:** Gruppenpasswort, dann Name und Avatar. Das Gerät merkt sich beides. Auf einem
  zweiten Gerät wählt man seinen vorhandenen Namen aus.†
- **Rangliste:** Top 3 auf einem Podest aus Dönerspießen, Rest als Liste. Platzwechsel sind animiert.
- **Bewerten:** neun Regler von 1 bis 10. Ein gezeichneter Döner reagiert auf jeden Regler.
  Am Ende fällt ein Stempel mit der Note; ab 9,0 gibt es Konfetti.
- **Was gab’s:** Döner, Dürüm, Dönerbox, Dönerteller, Lahmacun, Falafel, Pide oder eigener Eintrag. (Ergänzt auf Wunsch)
- **Ladensuche:** Vorschläge mit Adresse beim Tippen des Namens. Quelle ist OpenStreetMap über photon.komoot.io statt
  Google, weil Google ein Abrechnungskonto verlangt und das dauerhafte Speichern der Adressen einschränkt.
  Die Adresse auf der Ladenseite öffnet Google Maps. Ohne Suche geht es immer auch von Hand.
- **Kategorien:** Brot, Fleisch, Soße, Salat, Preis-Leistung, Service, Dönermann-Aura, Nachbeben, Wiederkommen-Drang.
- **Preisfeld:** gezahlter Preis in Euro, freiwillig. Rangliste und Ladenseite zeigen den Durchschnittspreis.
- **Note:** `(2 × Fleisch + Summe der acht anderen) / 10`. Ladennote = Schnitt aller Bewertungen,
  angezeigt mit einer Nachkommastelle. Gleichstand: mehr Bewertungen, dann Name.†
- **Jeder Besuch ist eine eigene Bewertung.** Eigene Bewertungen kann man ändern und löschen.†
- **Ladenseite:** Netzdiagramm mit einer Fläche je Person (Schnitt ihrer Besuche)†, dazu Preis, Datum, Kommentar.
- **Dönerrad:** wählt zufällig einen eingetragenen Laden.
- **Vorschau:** Ohne Firebase-Konfiguration läuft die Seite mit Beispieldaten nur auf dem Gerät
  und zeigt das deutlich an.†

## Zugang und Sicherheit
Ein gemeinsames Firebase-Konto (feste Adresse, Passwort = Gruppenpasswort). Nur dieses Konto
darf lesen und schreiben. Das Repo muss öffentlich sein, weil GitHub Pages kostenlos nur so geht;
Code und Firebase-Konfiguration sind also sichtbar, die Bewertungen nicht. Innerhalb der Gruppe
gilt Vertrauen: Die App prüft nicht, ob jemand den Namen eines anderen wählt.

## Technik
Wie die Vorlage `angebote-pp04w`: statische Dateien ohne Build-Schritt, hell und dunkel,
offline startfähig, `noindex`. Firebase liegt als fertige Datei im Repo.
