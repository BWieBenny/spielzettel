# Spielzettel – Design

Stand: 21.12.2026. Eigene Handball-App für Torhüter: Wurfbildanalyse der Gegner vor dem Spiel und Live-Statistik des eigenen Spiels auf der Bank. Vorbild im Zweck ist die App „BetterGK“ (Abo-App im App Store); Name, Aussehen und Code sind eigen.

## 1. Absicht und Warum

Benny und sein Torwartkollege wollen sich auf gegnerische Werfer vorbereiten. Dazu werten sie Spielaufzeichnungen des nächsten Gegners aus (Video läuft auf dem Laptop, das Handy ist das Erfassungsblatt) und sehen vor dem Spiel je Werfer, wohin er aus welcher Position wirft. Die Analysen liegen in einer Spieldatenbank auf dem Handy und werden als Datei getauscht, sodass sich beide die Arbeit teilen und gegenseitig die Analysen sehen können. Alternativ liefert Claude eine Analyse aus einem Videolink als Datei im gleichen Format.

Zweiter Zweck: Während des eigenen Spiels erfasst eine Person auf der Bank die Spielstatistik (Würfe mit Ergebnis, technische Fehler, Strafen, Torwartparaden).

Kein Abo, kein Konto, kein Server. Daten bleiben auf den Geräten.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Wurfbild je gegnerischem Werfer aus einem oder mehreren Spielen, wahlweise übereinandergelegt.
- Erfassung am Handy mit dem Daumen, schnell genug, um einem laufenden Video (Pause, eintragen, weiter) zu folgen.
- Spieldatenbank: analysierte Spiele und Live-Spiele speichern, wiederfinden, löschen.
- Austausch: Analyse als Datei teilen (WhatsApp, AirDrop, Mail) und einlesen; Format dokumentiert, damit Claude es erzeugen kann.
- Live-Statistik des eigenen Spiels, einhändig, mit Korrektur.
- Vorbereitungsansicht auf dem Handy, PDF-Export dazu.

**Nicht-Ziele**
- Kein Videoplayer in der App, keine Zeitmarken im Video (Video läuft auf dem Laptop).
- Keine automatische Synchronisation zwischen Geräten; Austausch ist immer eine Datei.
- Kein Zielpunkt im Tor bei der Live-Erfassung.
- Keine Assists, Ballgewinne, Auszeiten, Blocks in der Live-Statistik (nur: Wurf mit Ergebnis, technischer Fehler, Zeitstrafe/Verwarnung je Spieler; Parade/Tor je Torhüter).

**Anti-Ziele** (so wäre es ein Fehlschlag)
- Erfassung, die mehr als drei Tipps pro Wurf braucht oder zwei Hände.
- Datenverlust beim Browser-Aufräumen ohne Warnung und ohne Sicherungsweg.
- Analysen, die der Kollege nicht öffnen kann, weil er Android hat.
- Namen gegnerischer Spieler auf einem fremden Server.

## 3. Rahmenbedingungen

- Installierbare Web-App (PWA), eine HTML-Datei, wie `Apps\Durak` und `Apps\Korbflieger`. Läuft offline nach dem ersten Öffnen, auf iPhone (Safari) und Android (Chrome).
- Kein Node/Python auf dem Laptop: Build mit `bash build.sh` (Git Bash), Tests über `tools\test.ps1` mit lokalem PowerShell-Server und Edge headless, Icons über `icons.sh`.
- Ablage: `C:\Users\gaert\OneDrive\WorkWorkWork\Apps\Spielzettel`. Öffentliches Repo `BWieBenny/spielzettel`, GitHub Pages aus `main` (nur Push auf `main` erreicht die Handys). Im Repo liegt nur Code, keine Spieldaten.
- Speicher: IndexedDB (Spiele, Mannschaften, Spieler), `localStorage` nur für Einstellungen. `navigator.storage.persist()` anfordern; in den Einstellungen anzeigen, ob der Speicher als beständig gilt, sonst Hinweis zur Sicherung.
- Sprache der Oberfläche: Deutsch, Du-Form. Code-Bezeichner und Dateiformat englisch oder deutsch, wie es der Bauende hält, aber einheitlich; Regeln in `LIESMICH.md`.
- Teilen über Web Share API mit Datei (`navigator.share({files})`), Rückfall: Download der Datei. Einlesen über `<input type="file">` und Drag-and-drop am Laptop.
- Hochformat, Daumenbedienung. Zeichnen (Zielpunkt, Laufweg) mit Pointer Events auf SVG oder Canvas, ohne externe Bibliothek. PDF-Export über die Druckfunktion des Browsers (Druck-Stylesheet, „Als PDF sichern“ auf dem iPhone), keine PDF-Bibliothek.

## 4. Ansätze

Betrachtet wurden drei Wege; Benny hat A gewählt.

**A. Installierbare Web-App auf GitHub Pages** (gewählt). Eine Datei, offline, Daten nur auf dem Gerät, läuft auf iPhone und Android. Austausch als Datei. Nachteil: Browser-Speicher kann gelöscht werden; dagegen Sicherung als Datei und `storage.persist()`.

**B. claude.ai-Artefakt mit gemeinsamem Speicher** (wie Hausliste). Beide sähen automatisch dieselbe Datenbank. Verworfen: braucht Internet und ein Claude-Konto für den Kollegen, Punktewolken und viele Spiele sind im Artefakt-Speicher zäh, Namen gegnerischer Spieler lägen bei Anthropic.

**C. Native iOS-App.** Flüssigstes Zeichnen. Verworfen: nur per Xcode aufs Handy, kein Android, aufwendig zu pflegen.

## 5. Fachliches Modell

### Mannschaften und Spieler
- **Mannschaft:** Name, Kennzeichen „eigene“ oder „Gegner“. Eine Mannschaft ist als eigene markiert (Kader für die Live-Erfassung); es kann mehrere eigene geben (z. B. zweite Mannschaft), der Bauende hält es einfach.
- **Spieler:** gehört zu einer Mannschaft; Rückennummer (Pflicht), Name (optional), Torhüter ja/nein, optional Position (LA, RL, RM, RR, RA, KM) und Wurfarm (links/rechts/unbekannt).
- **Wiedererkennen beim Einlesen und Übereinanderlegen:** Zwei Spieler derselben Mannschaft sind dieselbe Person, wenn die Rückennummer gleich ist und die Namen entweder gleich sind oder mindestens einer leer ist. Stimmen Nummer und beide Namen nicht zusammen, bleiben es zwei Spieler (Anzeige dann „Nr. 7 Müller“ und „Nr. 7 Schulz“). Mannschaften werden über den Namen wiedererkannt (Groß/Klein und Leerzeichen egal); bei Unklarheit fragt die App beim Einlesen, welcher vorhandenen Mannschaft die Datei zugeordnet wird oder ob eine neue angelegt wird.

### Spiel (Datenbank-Eintrag)
- Art: **Analyse** (Gegner-Video) oder **Live** (eigenes Spiel).
- Datum, Heim, Gast, optional Wettbewerb/Saison, Endstand, Notiz, Quelle (z. B. Videolink), Ersteller (frei wählbarer Kurzname, z. B. „Benny“), angelegt/geändert.
- Eindeutige Kennung (zufällige ID), damit beim Einlesen erkannt wird, ob dasselbe Spiel schon da ist.
- Enthält seine Ereignisse (siehe unten). Eine Analyse enthält Würfe der analysierten Mannschaft (Gegner); eine Analyse kann auch Würfe beider Mannschaften enthalten, wenn Benny beim Video beide Seiten erfasst (Umschalter „welche Mannschaft wirft“).

### Wurf (Analyse)
Pflicht:
- Werfer (Spieler der werfenden Mannschaft; Schnellwahl über Rückennummernleiste; „unbekannt“ erlaubt)
- Wurfposition: Punkt in der Spielfeld-Draufsicht (halbes Feld, Tor unten), Koordinaten relativ 0–1; Schnellwahl „7 m“ und „Gegenstoß“ setzen eine feste Position und eine Situation
- Zielpunkt: Punkt frei in der Torfläche (relativ 0–1 in Breite und Höhe), mit Rahmen außerhalb für „vorbei“ (Zielpunkt darf außerhalb des Tors liegen, die Darstellung zeigt dann daneben/drüber) sowie Treffer auf Pfosten/Latte als eigenes Kennzeichen. **Ausnahme (Entscheidung Claude):** Der Zielpunkt darf fehlen, wenn der Wurf geblockt wurde oder der Zielpunkt im Video nicht erkennbar ist. Dafür gibt es am Torrand zwei Knöpfe „geblockt“ und „nicht erkennbar“, die den Wurf ohne Zielpunkt speichern (setzt bei „geblockt“ zugleich das Ergebnis). Solche Würfe zählen in allen Kennzahlen mit, erscheinen aber nicht in der Punktewolke; die Werferkarte nennt ihre Anzahl. Im Dateiformat ist `ziel` dann `null`.

Optional:
- Laufweg vor dem Wurf: Linienzug (Liste von Punkten) in der Draufsicht, gezeichnet mit dem Finger, endet an der Wurfposition
- Ergebnis: Tor, gehalten, vorbei, Pfosten/Latte, geblockt
- Wurfart: Sprungwurf, Schlagwurf, Heber, Dreher, Aufsetzer, Unterarm, Fallwurf; dazu Kennzeichen „Finte vorher“
- Situation: Überzahl, Unterzahl, Tempogegenstoß, 7 m, nach Sperre, Positionswechsel, freie Angabe
- Wurfarm (links/rechts), wenn er vom Spielerstamm abweicht
- Halbzeit (1/2) und Spielminute, frei eintippbar, nicht Pflicht
- Torhüter, der im Tor stand (Spieler der anderen Mannschaft, optional)

### Live-Ereignisse (eigenes Spiel)
Eine Person erfasst. Ereignisse je eigenem Feldspieler:
- **Wurf** mit Ergebnis (Tor, gehalten, vorbei/Pfosten, geblockt) und Schnellwahl-Position (Außen, Rückraum, Kreis, 7 m, Gegenstoß)
- **Technischer Fehler**
- **Zeitstrafe (2 min)**, **Verwarnung (gelb)**, **Disqualifikation (rot)**

Je eigenem Torhüter (wer im Tor steht, wird mit einem Tipp gewechselt):
- **Parade** oder **Gegentor**, mit Schnellwahl-Position des gegnerischen Wurfs (Außen, Rückraum, Kreis, 7 m, Gegenstoß); kein Zielpunkt

Dazu: Gegentore zählen den Spielstand des Gegners hoch, eigene Tore den eigenen; Halbzeitwechsel; Spielzeit läuft mit (Start/Pause von Hand, Anzeige Minute); jedes Ereignis trägt Halbzeit und Minute.

Korrektur: letzte Aktion rückgängig (sichtbarer Knopf, mehrstufig), Ereignisliste des Spiels mit Löschen und Ändern.

## 6. Oberfläche (Bedienung)

Vier Bereiche in einer unteren Leiste: **Gegner**, **Live**, **Spiele**, **Mehr**.

### Gegner (Wurfbildanalyse)
1. Gegner wählen oder anlegen → Liste der analysierten Spiele dieses Gegners und der Werfer.
2. **Neue Analyse:** Datum, Gegner, zweite Mannschaft (optional), Quelle. Danach Erfassungsbildschirm.
3. **Erfassungsbildschirm** (Hochformat, von oben nach unten):
   - Oben: Rückennummernleiste des Gegners (horizontal, Nummern groß; „+“ legt eine neue Nummer an; zuletzt gewählte Nummer bleibt markiert)
   - Mitte: Spielfeld-Draufsicht (halbes Feld). Tipp setzt die Wurfposition; Wischen zeichnet den Laufweg, der Endpunkt ist die Wurfposition. Schnellwahl „7 m“, „Gegenstoß“ als Knöpfe am Rand.
   - Darunter: Torfläche mit Rahmen. Tipp setzt den Zielpunkt. Damit ist der Wurf gespeichert (drei Tipps: Nummer, Feld, Tor). Ein kurzer Bestätigungsblitz, dann ist alles bereit für den nächsten Wurf.
   - Unten: ausklappbare Leiste mit den optionalen Angaben zum gerade gespeicherten Wurf (Ergebnis, Wurfart, Finte, Situation, Wurfarm, Halbzeit/Minute). Antippen ändert den letzten Wurf, ohne einen neuen zu beginnen.
   - Knöpfe: Rückgängig, Liste der Würfe dieser Analyse (ändern/löschen), Umschalter der werfenden Mannschaft, Fertig.
   - Textskizze:
     ```
     [ 3 ] [ 7 ] [ 9 ] [11] [14] [+]
     ┌──────────────────────────┐
     │     Draufsicht Halbfeld  │   7 m   Gegenstoß
     │   ·  Laufweg ~~~~> ●     │
     └──────────────────────────┘
     ┌──────────────────────────┐
     │ ┌──────────────────────┐ │
     │ │        Tor     ●     │ │   ← Rahmen = vorbei
     │ └──────────────────────┘ │
     └──────────────────────────┘
     Tor · gehalten · vorbei | Sprung · Schlag · Heber … | Finte | 1. HZ 12'
     ↶ Rückgängig        Liste (23)        Fertig
     ```
4. **Vorbereitungsansicht eines Gegners:**
   - Auswahl der Spiele (Mehrfachauswahl, Vorgabe: alle; ein Spiel allein ist genauso möglich). Übereinanderlegen ist damit die Auswahl mehrerer Spiele.
   - Filter: Ergebnis, Situation, Wurfart, Halbzeit, Wurfposition (Zone), Werfer.
   - Übersicht: Werferliste sortiert nach Anzahl Würfe, je Werfer Mini-Torbild (Punktewolke) und Kennzahlen (Würfe, Tore, Quote).
   - **Werferkarte:** großes Torbild als Punktewolke (Farbe je Ergebnis, Form je Wurfart, Größe fest), Draufsicht mit Wurfpositionen und Laufwegen, Kennzahlen: Würfe, Tore, Trefferquote, Verteilung nach Torzonen in Prozent (3×3-Raster als Auswertungsraster über die freie Punktewolke gelegt: oben/mitte/unten × links/mitte/rechts), Anteile Wurfarten, Finten, Situationen, Wurfarm. Freitext-Notiz je Werfer („wirft bei Finte immer nach außen“). **Entscheidung Claude:** Notizen reisen in jeder geteilten Analyse mit, je Ersteller getrennt (Liste „Benny: …“, „Kollege: …“); beim Einlesen werden sie zusammengeführt und nie überschrieben, nur die eigene Notiz ist auf dem eigenen Gerät änderbar.
   - **PDF-Export:** Druckansicht „Spickzettel“: eine Seite je Gegner mit allen Werfern kompakt, plus eine Seite je Werfer mit großer Karte; über Drucken/„Als PDF sichern“. **Entscheidung Claude:** Weil Drucken aus einer auf dem Home-Bildschirm installierten iPhone-App unzuverlässig ist, bietet der Export-Knopf zusätzlich „Als Bild teilen“: der Spickzettel wird als PNG (Canvas) gerendert und über das Teilen-Menü verschickt. Druck-Stylesheet zuerst bauen, Bild-Export danach; am Laptop reicht Drucken.

### Live (eigenes Spiel)
1. **Neues Spiel:** eigene Mannschaft, Gegner (Name reicht), Datum, Heim/Auswärts; Kader ankreuzen (wer ist dabei), Torhüter im Tor wählen.
2. **Erfassungsbildschirm:**
   - Kopf: Spielstand, Halbzeit, Zeit (Start/Pause), Rückgängig
   - Torhüter-Block: Name des Torhüters im Tor, Knöpfe **Parade** und **Gegentor**, Wechsel-Knopf; nach dem Tipp erscheint kurz die Positionsschnellwahl (Außen, Rückraum, Kreis, 7 m, Gegenstoß); kein Tipp = unbekannt, nach 3 s klappt sie weg
   - Spieler-Raster: alle angekreuzten Feldspieler als Kacheln (Nummer groß, Name klein). Tipp auf Kachel → Aktionsleiste: **Tor**, **gehalten**, **vorbei**, **geblockt**, **Fehler**, **2 min**, **gelb**, **rot**; bei Wurf anschließend Positionsschnellwahl wie oben, abwählbar. Zwei Tipps pro Ereignis, dritter optional.
   - Kacheln zeigen laufend kleine Zähler (Tore/Würfe, Fehler, Strafen).
   - Ereignisliste (aufklappbar) mit Löschen/Ändern.
3. **Auswertung eines Live-Spiels:** je Spieler Würfe/Tore/Quote (gesamt und je Position), Fehler, Strafen; je Torhüter Paraden/Gegentore/Quote (gesamt und je Position); Mannschaft gesamt; Verlauf des Spielstands (einfache Linie über die Spielzeit). Druckansicht dazu.

### Spiele (Datenbank)
- Liste aller Spiele, neueste oben, mit Art (Analyse/Live), Datum, Mannschaften, Anzahl Ereignisse, Ersteller, Kennzeichen „eingelesen von …“.
- Suche/Filter nach Mannschaft, Art, Saison.
- Je Spiel: öffnen (Erfassung fortsetzen oder Auswertung), **Teilen** (Datei), löschen (mit Nachfrage).
- **Einlesen:** Knopf „Datei einlesen“. Gleiche Spiel-ID schon vorhanden → Nachfrage „Ersetzen“ oder „Beide behalten“ (zweite Kopie bekommt eine neue ID und den Zusatz „(Kopie)“). Mannschaften und Spieler werden nach Abschnitt 5 zugeordnet; bei unklarer Mannschaft fragt die App.
- **Mehrere Spiele teilen:** Mehrfachauswahl → eine Datei mit mehreren Spielen (z. B. alle Analysen eines Gegners).

### Mehr
- Mannschaften und Kader pflegen (eigene und Gegner), Spieler zusammenführen (zwei Einträge → einer, wenn es doch dieselbe Person war) und trennen.
- Mein Kurzname (Ersteller), Theme hell/dunkel (Systemvorgabe).
- **Sicherung:** gesamte Datenbank als eine Datei teilen/herunterladen; Sicherung einlesen (ersetzt alles, mit doppelter Nachfrage, oder fügt hinzu).
- Speicherstatus (beständig ja/nein, belegter Platz, Anzahl Spiele), Hinweis zur Installation auf dem Home-Bildschirm, Version.
- Kurzanleitung Claude-Analyse: Verweis auf `LIESMICH.md`-Abschnitt und Beispieldatei.

## 7. Dateiformat (Austausch und Claude)

- JSON, UTF-8, Endung `.spielzettel.json`, damit der Kollege sie erkennt. Mime-Type `application/json`.
- Kopf: `format: "spielzettel"`, `version: 1`, `exportiert` (Zeitstempel), `von` (Kurzname).
- Inhalt: `mannschaften[]` (ID, Name, eigene ja/nein, `spieler[]` mit ID, Nummer, Name, Torhüter, Position, Wurfarm, `notizen[]` je Ersteller: `{von, text, geaendert}`), `spiele[]` (alle Felder aus Abschnitt 5, Ereignisse eingebettet; Verweise auf Spieler über IDs; zusätzlich redundant Nummer und Name des Spielers im Ereignis, damit eine Datei auch dann lesbar bleibt, wenn eine ID fehlt).
- Koordinaten: Feld `x` 0–1 (links→rechts aus Sicht des Werfers, Tor unten), `y` 0–1 (0 = 15 m vor dem Tor → Torlinie 1; Ruling Task 5, ursprünglich Mittellinie). Tor `x` 0–1 (links→rechts aus Sicht des Werfers), `y` 0–1 (Latte 0 → Boden 1); Werte außerhalb 0–1 bedeuten vorbei. Pfosten/Latte als Kennzeichen `alu: "pfostenL"|"pfostenR"|"latte"`.
- IDs: zufällig (UUID). Eine von Claude erzeugte Datei darf IDs weglassen; die App vergibt dann welche beim Einlesen und ordnet Spieler über Nummer+Name zu.
- `LIESMICH.md` enthält das Format vollständig mit einem Minimalbeispiel und einer Anleitung, wie Claude aus einem Video eine Datei erzeugt (Pflichtfelder, erlaubte Werte, Koordinatenkonvention, Unsicherheit als Notiz je Wurf). Die App prüft Dateien beim Einlesen und meldet verständlich, was fehlt oder ungültig ist (Zeile/Wurf-Nummer).
- Sicherungsdatei = dasselbe Format mit allen Mannschaften und Spielen plus `sicherung: true`.

## 8. Aufbau des Projekts

```
Apps\Spielzettel\
  LIESMICH.md           Bedienung, Aufbau, Dateiformat, Claude-Anleitung, Bauen/Testen, Veröffentlichung
  docs\                 dieses Design, Bauplan
  src\shell.html        HTML-Gerüst
  src\app.css
  src\daten.js          Modell, Validierung, Zusammenführen, Import/Export (reine Funktionen, testbar)
  src\db.js             IndexedDB-Schicht
  src\analyse.js        Erfassungsbildschirm Wurfbild (Zeichnen)
  src\auswertung.js     Kennzahlen, Punktewolke, Werferkarte, Druckansichten
  src\live.js           Live-Erfassung und -Auswertung
  src\ui.js, src\app.js Navigation, Listen, Einstellungen
  build.sh              baut index.html, setzt Cache-Namen in sw.js
  sw.js, manifest.webmanifest, Icons (icons.sh, icon.html)
  tests\                Einheitentests (daten.js) und Oberflächentests, serve.ps1
  tools\test.ps1        Testlauf mit Edge headless
```

Die Modulaufteilung ist ein Vorschlag; der Bauende darf anders schneiden, solange `daten.js` ohne Browser-Oberfläche testbar bleibt.

## 8a. Entscheidungen nach Prüferlesung (Claude, 21.12.2026)

Ein Prüfer hat das Dokument als Bauender gelesen. Drei Punkte hat Claude entschieden, damit das Dateiformat `version: 1` von Anfang an stimmt:
1. Zielpunkt darf fehlen (geblockt, nicht erkennbar), siehe Abschnitt 5.
2. Werfer-Notizen reisen je Ersteller mit und werden zusammengeführt, siehe Abschnitt 6 und 7.
3. Spickzettel zusätzlich als Bild teilbar, weil Drucken aus der installierten iPhone-App unsicher ist, siehe Abschnitt 6.

Vom Prüfer selbst entschieden und in `LIESMICH.md` zu dokumentieren: Zoneneinteilung des Felds, Ergebnis aus Rahmen/Alu ableiten, Spielerdaten-Konflikt beim Einlesen (lokal gewinnt, leere Felder werden aufgefüllt), Gegentor bei leerem Tor, Uhr über Zeitstempel, fiktive Namen in der Beispieldatei (öffentliches Repo).

## 9. Dem Bauenden überlassen

- Genaue Gestaltung (Farben, Icon: Zettel mit Handball oder Torskizze), solange Hochformat, große Tippflächen (≥ 44 px) und Dunkelmodus.
- Zeichenlogik für Laufwege (Glättung, Mindestlänge für „das war ein Wisch, kein Tipp“).
- Darstellung der Punktewolke (Farben je Ergebnis, Formen je Wurfart, Legende).
- Druck-Layout.
- Testumfang: Einheitentests für Modell, Zusammenführen, Import/Export, Kennzahlen; Oberflächentests für die drei Kernwege (Analyse erfassen, Live erfassen, Datei teilen und einlesen).
- Reihenfolge der Umsetzung; Vorschlag: Modell und Datei → Analyse-Erfassung → Vorbereitungsansicht → Spiele/Teilen/Einlesen → Live → Druck → Veröffentlichung.

## 10. Offene Punkte

- Erster Test der Claude-Analyse an einem echten Video: Genauigkeit von Wurfposition und Zielpunkt prüfen; danach ggf. Hinweise in die Anleitung.
- Repo-Name `BWieBenny/spielzettel` und Veröffentlichung erst nach Bennys Freigabe (GitHub ist öffentlich).
