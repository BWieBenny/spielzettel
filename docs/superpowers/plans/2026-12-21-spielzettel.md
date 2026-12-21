# Spielzettel – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Installierbare Web-App „Spielzettel“ für Handball-Torhüter: Wurfbildanalyse gegnerischer Werfer aus Videos, Live-Statistik des eigenen Spiels, Spieldatenbank auf dem Gerät, Austausch als Datei.

**Architecture:** Eine HTML-Datei (aus `src/` per `build.sh` gebaut) ohne externe Bibliotheken. Reine Fachmodule (`daten.js`, `auswertung.js`, `grafik.js`) sind ohne Oberfläche testbar; `db.js` kapselt IndexedDB; `ui.js`/`app.js` Navigation und Dialoge; `analyse.js`, `gegner.js`, `live.js`, `spiele.js`, `mehr.js`, `druck.js` je ein Bereich. Alles hängt am globalen Namensraum `SZ`.

**Tech Stack:** Vanilla JS (ES2020, kein Modul-Bundler), SVG für Feld/Tor, IndexedDB, Web Share API, Service Worker; Build mit Git Bash (`build.sh`), Tests mit PowerShell-Server + Edge headless (`tools/test.ps1`), wie `Apps/Durak`.

**Spec:** `Apps/Spielzettel/docs/2026-12-21-spielzettel-design.md`

## Global Constraints

- Ablage `C:\Users\gaert\OneDrive\WorkWorkWork\Apps\Spielzettel`; alle Pfade unten relativ dazu. Git-Repo lokal; **kein Push, kein GitHub-Repo ohne Bennys ausdrückliches Ja** (Design §10).
- Oberfläche Deutsch, Du-Form. Code-Bezeichner deutsch (wie Durak), Dateiformat-Schlüssel deutsch, klein, ohne Umlaute (`ziel`, `wurfart`, `laufweg`).
- Keine externen Bibliotheken, kein CDN (anders als Durak). Kein Node/Python: Build nur `bash build.sh`, Tests nur `powershell -ExecutionPolicy Bypass -File tools\test.ps1`.
- Hochformat, Tippflächen ≥ 44 px, Dunkelmodus über `prefers-color-scheme`.
- Speicher IndexedDB `spielzettel` (Tests: `spielzettel-test`), Einstellungen `localStorage` Präfix `sz.`.
- Dateiformat `format:"spielzettel"`, `version:1`, Endung `.spielzettel.json`.
- Koordinaten: Feld `x` 0–1 links→rechts aus Sicht des Werfers, `y` 0 Mittellinie → 1 Torlinie. Tor `x` 0–1 links→rechts aus Sicht des Werfers, `y` 0 Latte → 1 Boden; außerhalb 0–1 = vorbei; `ziel: null` erlaubt (geblockt/nicht erkennbar); `alu: null|"pfostenL"|"pfostenR"|"latte"`.
- Erlaubte Werte (Design §5): Ergebnis `tor|gehalten|vorbei|alu|geblockt`; Wurfart `sprung|schlag|heber|dreher|aufsetzer|unterarm|fall`; Situation `ueberzahl|unterzahl|tempo|7m|sperre|positionswechsel|frei`; Position `LA|RL|RM|RR|RA|KM`; Wurfarm `links|rechts|null`; Live-Position `aussen|rueckraum|kreis|7m|gegenstoss|null`; Live-Ereignis `wurf|fehler|zeitstrafe|gelb|rot|parade|gegentor|wechsel|halbzeit`.
- Beispieldaten in Tests und `docs/beispiel.spielzettel.json` nur mit erfundenen Namen (öffentliches Repo geplant).
- Test-Port 8767 (Durak nutzt 8766).

## Review Focus

1. Datei einlesen mit kaputtem JSON, fremdem `format`, höherer `version` oder fehlendem Pflichtfeld in Wurf 17 → verständliche Fehlermeldung mit Spiel/Wurf-Nummer, nichts wird gespeichert. (Test in Task 2.)
2. Wisch, der auf dem Feld beginnt und außerhalb endet, oder Tipp mit leichtem Zittern → wird als Tipp gewertet, Laufweg nur ab 12 px Strecke; kein halb gespeicherter Wurf. (Test in Task 8.)
3. Rückgängig im Live-Spiel nach einem Torwartwechsel oder Gegentor stellt Spielstand und Torhüter im Tor korrekt zurück. (Test in Task 11.)
4. Gleiche Datei zweimal einlesen: zweites Mal erscheint die Nachfrage; „Beide behalten“ erzeugt eine neue Spiel-ID mit Zusatz „(Kopie)“, Spieleranzahl wächst nicht. (Test in Task 2 und 10.)
5. IndexedDB nicht beständig oder blockiert (privater Modus Safari): App startet trotzdem, Mehr zeigt Warnung, Sicherung als Datei funktioniert. (Test in Task 3 und 7.)

---

## Dateistruktur

| Datei | Aufgabe |
|---|---|
| `src/shell.html` | HTML-Gerüst mit `<!--CSS-->`/`<!--JS-->`-Markern, `<div id="app">`, SW-Registrierung |
| `src/app.css` | Stil, Tabs, Kacheln, Dialoge, Dunkelmodus, Druck (`@media print`) |
| `src/daten.js` | `SZ.Daten`: Konstanten, Konstruktoren, `uuid`, Spieler-Gleichheit, Dateiprüfung, Export, Import-Plan/-Anwendung |
| `src/db.js` | `SZ.DB`: IndexedDB-Schicht, Einstellungen |
| `src/auswertung.js` | `SZ.Auswertung`: Zonen, Filter, Kennzahlen Wurfbild, Werferübersicht, Live-Auswertung |
| `src/grafik.js` | `SZ.Grafik`: SVG-Strings für Feld, Tor, Punktewolke, Laufwege, Verlaufslinie |
| `src/ui.js` | `SZ.UI`: `el`, Router (`#/gegner`, `#/live`, `#/spiele`, `#/mehr` + Unterpfade), Tabs, `toast`, `frage`, `formular` |
| `src/analyse.js` | `SZ.Analyse`: Gestenerkennung, Erfassungsbildschirm Wurfbild |
| `src/gegner.js` | `SZ.Gegner`: Gegnerliste, Vorbereitungsansicht, Werferkarte, Notizen |
| `src/live.js` | `SZ.Live`: Live-Zustand (reine Reduktion), Erfassungsbildschirm, Auswertung |
| `src/spiele.js` | `SZ.Spiele`: Spieleliste, Teilen, Einlesen mit Dialogen |
| `src/mehr.js` | `SZ.Mehr`: Mannschaften/Kader, Zusammenführen, Kurzname, Speicherstatus, Sicherung |
| `src/druck.js` | `SZ.Druck`: Spickzettel-Druckansicht, Bild-Export |
| `src/app.js` | Start: DB öffnen, Router starten, `storage.persist()` |
| `build.sh`, `sw.js`, `manifest.webmanifest`, `icons.sh`, `icon.html` | PWA, wie Durak |
| `tests/lib.js`, `tests/serve.ps1`, `tests/index.html`, `tests/ui.html`, `tests/t-*.js` | Tests |
| `tools/test.ps1` | Testlauf |
| `LIESMICH.md`, `docs/beispiel.spielzettel.json` | Doku, Dateiformat, Claude-Anleitung |

Testaufruf überall: `powershell -ExecutionPolicy Bypass -File tools\test.ps1 -Suite unit` bzw. `-Suite ui`; Erwartung „N bestanden, 0 fehlgeschlagen“, Exit 0. Einzeltest im Browser: `http://localhost:8767/tests/index.html?only=<Name>`.

---

### Task 0: Projektgerüst und Testlauf

**Files:**
- Create: `build.sh`, `src/shell.html`, `src/app.css` (leer), `src/app.js` (leer), `sw.js`, `manifest.webmanifest`, `tests/lib.js`, `tests/serve.ps1`, `tests/index.html`, `tests/ui.html`, `tests/t-geruest.js`, `tools/test.ps1`, `.gitignore`, `LIESMICH.md` (Gerüst)

**Interfaces:**
- Produces: Testbibliothek `test(name, fn)`, `ok`, `eq`, `deep`, `sleep`, `until`, `runTests(suite)` (aus Durak übernehmen). `tests/index.html` lädt `lib.js`, dann `../src/daten.js`, `../src/auswertung.js`, `../src/grafik.js`, `../src/live.js`, dann `t-*.js`; `tests/ui.html` lädt zusätzlich alle übrigen `src/*.js` und `app.css` und setzt `window.__suite='ui'`, `window.SZ_TEST=true` (DB-Name `spielzettel-test`, kein SW).

- [ ] **Schritt 1:** `tests/lib.js`, `tests/serve.ps1`, `tools/test.ps1` aus `Apps/Durak` kopieren; in `serve.ps1` und `test.ps1` Port 8767, Suiten nur `unit|ui|alle`, Edge-Profilpräfix `spielzettel-edge-`.
- [ ] **Schritt 2:** `build.sh` aus Durak kopieren; `JS="src/daten.js src/db.js src/auswertung.js src/grafik.js src/ui.js src/analyse.js src/gegner.js src/live.js src/spiele.js src/mehr.js src/druck.js src/app.js"`, Cache-Name `spielzettel-$VER`. Fehlende Dateien dürfen den Build nicht brechen (`[ -f "$f" ] && cat "$f"`).
- [ ] **Schritt 3:** `src/shell.html` nach Durak-Vorbild ohne CDN-Skripte: Titel „Spielzettel“, `theme-color #1b4332`, `apple-mobile-web-app-title` Spielzettel, SW-Registrierung nur wenn `!window.SZ_TEST`.
- [ ] **Schritt 4:** `sw.js` aus Durak: `CACHE='spielzettel-dev'`, `SHELL` ohne CDN, `CDN=[]`. `manifest.webmanifest`: name/short_name „Spielzettel“, description „Wurfbild der Gegner und Live-Statistik für Handball-Torhüter“, `background_color #0b1f16`, `theme_color #1b4332`.
- [ ] **Schritt 5:** `tests/t-geruest.js`: `test('Testbibliothek läuft', () => eq(1+1, 2))`. `tests/index.html` und `tests/ui.html` wie oben (Skripte, die es noch nicht gibt, erzeugen 404 – deshalb in beiden Seiten nur die in dieser Task vorhandenen Dateien eintragen und je Task ergänzen).
- [ ] **Schritt 6:** `.gitignore`: `tests/ergebnis/`, `index.html` **nicht** ignorieren (GitHub Pages braucht es). `LIESMICH.md`: Überschrift, Zweck in zwei Sätzen, Verweis auf Design und Plan, Abschnitte „Bauen und testen“ (Befehle) und „Dateiformat“ (Platzhalter).
- [ ] **Schritt 7:** `git init`, `git add -A`, `git commit -m "Projektgerüst Spielzettel: Build, Tests, PWA-Rahmen"`.
- [ ] **Schritt 8:** Testlauf `tools\test.ps1 -Suite alle` → `unit: 1 bestanden, 0 fehlgeschlagen`, `ui: 0 bestanden, 0 fehlgeschlagen`, Exit 0.

---

### Task 1: Modell (`daten.js`, Teil 1)

**Files:**
- Create: `src/daten.js`, `tests/t-daten.js`
- Modify: `tests/index.html`, `tests/ui.html`

**Interfaces:**
- Produces (`SZ.Daten`):
  - Konstanten: `ERGEBNISSE`, `WURFARTEN`, `SITUATIONEN`, `POSITIONEN`, `LIVE_POSITIONEN`, `LIVE_ARTEN` (Arrays der erlaubten Werte aus Global Constraints) und `BESCHRIFTUNG` (Objekt Wert → deutsche Anzeige, z. B. `sprung:'Sprungwurf'`, `tempo:'Tempogegenstoß'`).
  - `uuid() -> string` (`crypto.randomUUID` mit Rückfall).
  - `neueMannschaft({name, eigene=false}) -> {id, name, eigene, spieler:[], angelegt}`
  - `neuerSpieler({nummer, name='', torhueter=false, position=null, wurfarm=null}) -> {id, nummer:number, name, torhueter, position, wurfarm, notizen:[]}`
  - `neuesSpiel({art:'analyse'|'live', datum, heimId, gastId, heimName, gastName, saison='', quelle='', von=''}) -> {id, art, datum, heimId, gastId, heimName, gastName, saison, quelle, von, endstand:null, notiz:'', ereignisse:[], angelegt, geaendert}`
  - `neuerWurf({mannschaftId, spielerId=null, nummer=null, name='', pos:{x,y}, ziel:{x,y}|null, alu=null, laufweg=[], ergebnis=null, wurfart=null, finte=false, situation=null, wurfarm=null, halbzeit=null, minute=null, torhueterId=null}) -> {id, typ:'wurf', ...}`
  - `neuesLiveEreignis({art, spielerId=null, nummer=null, ergebnis=null, position=null, halbzeit, minute, sekunde}) -> {id, typ:'live', ...}`
  - `spielerGleich(a, b) -> boolean`: gleiche `nummer` und (`a.name`==`b.name` nach `normName` oder einer leer).
  - `normName(s) -> string`: trim, Mehrfach-Leerzeichen zu einem, Kleinschreibung.
  - `ergebnisAusZiel(ziel, alu) -> 'vorbei'|'alu'|null`: außerhalb 0–1 → `vorbei`; `alu` gesetzt → `alu`; sonst `null` (Ergebnis bleibt offen).

- [ ] **Schritt 1:** `tests/t-daten.js` mit Tests: `neuerSpieler setzt Vorgaben` (notizen leer, torhueter false), `spielerGleich: gleiche Nummer, ein Name leer → true`, `spielerGleich: gleiche Nummer, Namen „Müller“/„ Müller “ → true`, `spielerGleich: gleiche Nummer, Namen Müller/Schulz → false`, `spielerGleich: andere Nummer → false`, `ergebnisAusZiel: x=1.1 → vorbei`, `ergebnisAusZiel: alu=latte → alu`, `ergebnisAusZiel: ziel null → null`, `uuid liefert 36 Zeichen, zweimal verschieden`.
- [ ] **Schritt 2:** Testlauf → FAIL (`SZ is not defined`).
- [ ] **Schritt 3:** `src/daten.js` schreiben (`window.SZ = window.SZ || {}; SZ.Daten = (() => { ... })();`).
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Modell: Mannschaft, Spieler, Spiel, Wurf, Live-Ereignis“.

---

### Task 2: Dateiformat – Prüfen, Export, Import (`daten.js`, Teil 2)

**Files:**
- Modify: `src/daten.js`, `tests/t-daten.js`
- Create: `tests/t-datei.js`, `docs/beispiel.spielzettel.json`

**Interfaces:**
- Produces (`SZ.Daten`):
  - `exportiere({mannschaften, spiele, von, sicherung=false}) -> object` mit `format:'spielzettel'`, `version:1`, `exportiert` (ISO), `von`, `sicherung`, `mannschaften` (nur die, auf die `spiele` verweisen, bei Sicherung alle), `spiele`.
  - `dateiname(spiele, sicherung) -> string`: `Spielzettel-Sicherung-JJJJ-MM-TT.spielzettel.json` oder `Heim-Gast-JJJJ-MM-TT.spielzettel.json` (ein Spiel) oder `Spielzettel-N-Spiele-JJJJ-MM-TT.spielzettel.json`.
  - `pruefeDatei(obj) -> {ok:boolean, fehler:string[]}`: Meldungen deutsch mit Ort, z. B. `„Spiel 2, Wurf 17: ziel.x muss eine Zahl sein“`, `„Unbekanntes Format“`, `„Version 2 wird nicht unterstützt (App kann 1)“`. Fehlende IDs sind **kein** Fehler (Claude-Dateien). Unbekannte Werte in Ergebnis/Wurfart/Situation sind Fehler.
  - `planeImport(lokal:{mannschaften, spiele}, datei) -> {spiele:[{spiel, status:'neu'|'vorhanden'}], mannschaften:[{dateiMannschaft, zuordnung:'gefunden'|'neu'|'unklar', kandidaten:[{id,name}]}]}`; `gefunden` wenn genau eine lokale Mannschaft mit gleichem `normName`, `unklar` wenn Name fehlt oder mehrere passen (dann `kandidaten` = alle lokalen Mannschaften gleicher `eigene`-Art).
  - `wendeImportAn(lokal, datei, entscheidungen:{spiele:{[spielId]:'ersetzen'|'kopie'|'ueberspringen'}, mannschaften:{[dateiMannschaftId]: lokaleId|'neu'}}) -> {mannschaften, spiele, bericht:{neu, ersetzt, kopiert, spielerNeu, spielerZugeordnet}}`: Spieler über `spielerGleich` zuordnen, fehlende anlegen, leere Felder (Name, Position, Wurfarm) auffüllen, `notizen` je `von` zusammenführen (gleicher `von` → neuerer `geaendert` gewinnt); Ereignisse auf lokale Spieler-IDs umschreiben; `kopie` → neue Spiel-ID, `notiz` beginnt mit „(Kopie) “; Dateien ohne IDs bekommen welche.

- [ ] **Schritt 1:** `docs/beispiel.spielzettel.json`: eine Analyse „TSV Musterstadt“ gegen „HSG Beispielhausen“, 4 Würfe (einer `ziel:null, ergebnis:'geblockt'`, einer `alu:'latte'`, einer mit `laufweg` aus 4 Punkten, einer mit `situation:'7m'`), Spieler ohne IDs, eine Notiz. Dient als Testfixture (per `fetch('../docs/beispiel.spielzettel.json')` in `t-datei.js`) und als Vorlage für Claude.
- [ ] **Schritt 2:** `tests/t-datei.js`: `pruefeDatei: Beispiel ist gültig`, `pruefeDatei: fremdes format → Fehler „Unbekanntes Format“`, `pruefeDatei: version 2 → Fehler nennt Version`, `pruefeDatei: ziel.x als Text → Fehler nennt „Spiel 1, Wurf 1“`, `pruefeDatei: wurfart 'xyz' → Fehler`, `exportiere/pruefeDatei: Rundlauf gültig`, `planeImport: leere Datenbank → alles neu, Mannschaft neu`, `planeImport: Mannschaft „hsg beispielhausen“ vorhanden → gefunden`, `planeImport: zwei Mannschaften gleichen Namens → unklar mit 2 Kandidaten`, `planeImport: gleiche Spiel-ID → vorhanden`, `wendeImportAn: Spieler Nr. 7 ohne Name wird lokalem „7 Müller“ zugeordnet, Spieleranzahl bleibt`, `wendeImportAn: Nr. 7 Schulz neben 7 Müller → zweiter Spieler`, `wendeImportAn: kopie → neue ID, Notiz beginnt mit (Kopie), Spieleranzahl unverändert`, `wendeImportAn: Notizen zweier Ersteller bleiben beide`, `wendeImportAn: Datei ohne IDs → alle Ereignisse haben spielerId`, `dateiname: ein Spiel → Heim-Gast-Datum`.
- [ ] **Schritt 3:** Testlauf → FAIL.
- [ ] **Schritt 4:** Funktionen in `src/daten.js` implementieren.
- [ ] **Schritt 5:** Testlauf → PASS.
- [ ] **Schritt 6:** Commit „Dateiformat v1: Prüfung, Export, Import mit Zusammenführen“.

---

### Task 3: IndexedDB-Schicht (`db.js`)

**Files:**
- Create: `src/db.js`, `tests/t-db.js`
- Modify: `tests/ui.html` (lädt `db.js`, `t-db.js`)

**Interfaces:**
- Produces (`SZ.DB`, alle Funktionen `async`, Promises):
  - `oeffne(name='spielzettel') -> Promise<void>`; Stores `mannschaften` (key `id`), `spiele` (key `id`, Index `datum`, `art`), Version 1.
  - `alleMannschaften()`, `speichereMannschaft(m)`, `loescheMannschaft(id)`, `alleSpiele()` (sortiert `datum` absteigend), `holeSpiel(id)`, `speichereSpiel(s)` (setzt `geaendert`), `loescheSpiel(id)`, `ersetzeAlles({mannschaften, spiele})`, `leere()`.
  - `einstellung(key, wert?)`: `localStorage` `sz.<key>` lesen/schreiben (JSON).
  - `speicherStatus() -> Promise<{bestaendig:boolean|null, belegt:number|null, spiele:number}>` über `navigator.storage.persisted()`/`estimate()`, bei Fehlen `null`.
  - `verfuegbar() -> boolean`: `indexedDB` vorhanden und `oeffne` gelungen; bei Fehlschlag arbeitet die App mit einem Speicher im Arbeitsspeicher (gleiche API, Flag `SZ.DB.nurSpeicher=true`).

- [ ] **Schritt 1:** `tests/t-db.js` (Suite ui): `DB: öffnen, Mannschaft speichern, lesen`, `DB: Spiel speichern setzt geaendert, holeSpiel findet es`, `DB: alleSpiele sortiert neueste zuerst`, `DB: löschen`, `DB: ersetzeAlles leert vorher`, `DB: einstellung schreibt und liest JSON`, `DB: speicherStatus liefert Objekt mit spiele=Anzahl`. Jeder Test ruft vorher `await SZ.DB.oeffne('spielzettel-test'); await SZ.DB.leere()`.
- [ ] **Schritt 2:** Testlauf `-Suite ui` → FAIL.
- [ ] **Schritt 3:** `src/db.js` implementieren (Promise-Wrapper um `IDBRequest`).
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „IndexedDB-Schicht mit Rückfall auf Arbeitsspeicher“.

---

### Task 4: Kennzahlen (`auswertung.js`)

**Files:**
- Create: `src/auswertung.js`, `tests/t-auswertung.js`
- Modify: `tests/index.html`

**Interfaces:**
- Produces (`SZ.Auswertung`):
  - `feldZone(pos) -> 'LA'|'RL'|'RM'|'RR'|'RA'|'KM'|'7m'`: Zonen über `x` (Fünftel: 0–0.2 LA, 0.2–0.4 RL, 0.4–0.6 RM, 0.6–0.8 RR, 0.8–1 RA) und `y` (≥ 0.78 → KM, außer Mitte mit 7-m-Marke `x` 0.48–0.52 und `y` 0.70–0.74 → `7m`). Werte in `SZ.Auswertung.ZONEN` als Objekt dokumentiert.
  - `torZone(ziel) -> 'ol'|'om'|'or'|'ml'|'mm'|'mr'|'ul'|'um'|'ur'|'daneben'|null` (Drittel in x und y; außerhalb → `daneben`; `null` bleibt `null`).
  - `filtereWuerfe(wuerfe, filter:{ergebnis?:string[], situation?:string[], wurfart?:string[], halbzeit?:number[], zone?:string[], spielerId?:string[]}) -> wuerfe[]` (leere/fehlende Filter = alles).
  - `wurfbild(wuerfe) -> {anzahl, tore, quote (0–1, 0 bei 0 Würfen), ohneZiel, zonen:{ol:…, daneben:…} (Anzahl), zonenProzent, wurfarten:{}, finten, situationen:{}, arm:{links,rechts,unbekannt}, alu}`.
  - `werferUebersicht(spiele, mannschaftId, filter) -> [{spielerId, nummer, name, bild:wurfbild, wuerfe}]` sortiert nach `anzahl` absteigend; `spielerId null` werden unter `nummer`+`name` gruppiert.
  - `liveAuswertung(spiel, mannschaft) -> {spieler:[{spielerId, nummer, name, wuerfe, tore, quote, jePosition:{aussen:{wuerfe,tore},…}, fehler, zeitstrafen, gelb, rot}], torhueter:[{spielerId, nummer, name, paraden, gegentore, quote, jePosition}], gesamt:{tore, gegentore, wuerfe, quote, fehler}, verlauf:[{minute, eigene, gegner}]}`.

- [ ] **Schritt 1:** `tests/t-auswertung.js`: `feldZone: (0.1,0.5) → LA`, `feldZone: (0.5,0.9) → KM`, `feldZone: (0.5,0.72) → 7m`, `torZone: (0.1,0.1) → ol`, `torZone: (1.2,0.5) → daneben`, `torZone: null → null`, `filtereWuerfe: ergebnis [tor] liefert nur Tore`, `wurfbild: 4 Würfe, 2 Tore → quote 0.5, ohneZiel 1`, `wurfbild: leer → quote 0`, `werferUebersicht: gruppiert zwei Würfe derselben Nummer ohne spielerId`, `liveAuswertung: Spielstand aus Ereignissen, Torhüterquote, verlauf hat je Tor/Gegentor einen Punkt`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/auswertung.js` implementieren.
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Kennzahlen: Zonen, Filter, Wurfbild, Live-Auswertung“.

---

### Task 5: SVG-Grafik (`grafik.js`)

**Files:**
- Create: `src/grafik.js`, `tests/t-grafik.js`
- Modify: `tests/index.html`

**Interfaces:**
- Produces (`SZ.Grafik`, alle liefern SVG-Markup als String; `viewBox` fest, Füllung über CSS-Klassen):
  - `FELD = {w:400, h:300}`, `TOR = {w:300, h:200, rand:40}` (Rand = Bereich außerhalb des Tors für „vorbei“).
  - `feld({wuerfe=[], laufwege=true, klasse=''}) -> string`: Halbfeld mit Torraum (6 m), Freiwurflinie (9 m, gestrichelt), 7-m-Marke, Tor unten; je Wurf `<circle class="wurf wurf-<ergebnis>" data-id>`; Laufweg `<polyline class="laufweg">`.
  - `tor({wuerfe=[], raster=false}) -> string`: Torrahmen mit Pfosten/Latte, Rand; je Wurf mit `ziel` `<g class="punkt punkt-<ergebnis> form-<wurfart>" data-id>` (Kreis für Standard, Raute `dreher`, Dreieck `heber`, Quadrat `aufsetzer`, Kreis mit Punkt `sprung`); `raster=true` zeichnet 3×3-Hilfslinien.
  - `feldZuSvg(pos) -> {x,y}` / `svgZuFeld(x,y) -> pos` und `torZuSvg(ziel)` / `svgZuTor(x,y)` (Umrechnung relativ ↔ viewBox, Tor inkl. Rand, so dass `svgZuTor` außerhalb 0–1 liefern kann).
  - `verlauf(punkte:[{minute,eigene,gegner}]) -> string`: zwei Linien, 60 Minuten breit.
  - `legende(art:'ergebnis'|'wurfart') -> string` (HTML).

- [ ] **Schritt 1:** `tests/t-grafik.js`: `feld: enthält Torraum und 7-m-Marke`, `feld: ein Wurf → ein circle.wurf-tor`, `feld: Laufweg → polyline mit 4 Punkten`, `tor: Wurf ohne ziel erzeugt keinen Punkt`, `tor: ziel außerhalb liegt im Rand (Koordinate < rand oder > rand+w)`, `svgZuTor ∘ torZuSvg ist Identität (±0.001)`, `svgZuFeld ∘ feldZuSvg ist Identität`, `verlauf: zwei polyline`. Prüfung über `new DOMParser().parseFromString(svg,'image/svg+xml')` und `querySelectorAll`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/grafik.js` implementieren.
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „SVG: Feld, Tor, Punktewolke, Laufwege, Verlauf“.

---

### Task 6: Oberflächengerüst (`ui.js`, `app.js`, `app.css`)

**Files:**
- Create: `src/ui.js`, `tests/t-ui.js`
- Modify: `src/app.js`, `src/app.css`, `tests/ui.html`

**Interfaces:**
- Produces (`SZ.UI`):
  - `el(tag, attrs={}, ...kinder) -> HTMLElement` (`attrs.class`, `attrs.on:{click:fn}`, `attrs.html`, `attrs.data:{}`).
  - Router: `SZ.UI.route(pfad, render:(params)=>HTMLElement|Promise)` registriert `#/gegner`, `#/gegner/:id`, `#/analyse/:spielId`, `#/live`, `#/live/:spielId`, `#/live/:spielId/auswertung`, `#/spiele`, `#/mehr`, `#/mehr/mannschaft/:id`, `#/gegner/:id/werfer/:spielerId`, `#/druck/:gegnerId`; `SZ.UI.gehe(pfad)`; `SZ.UI.start()` rendert in `#app`: Kopf (Titel der Seite, optional Zurück), Inhalt, untere Tableiste (Gegner, Live, Spiele, Mehr) mit aktivem Tab; Seiten ohne Tableiste: `analyse`, `live/:id` (Erfassung braucht Platz) – Flag `vollbild:true` im `route`-Aufruf.
  - `toast(text, ms=1800)`, `frage(text, optionen:[{text, wert, gefahr?}]) -> Promise<wert>` (Dialog, Abbrechen → `null`), `formular(titel, felder:[{name, label, typ:'text'|'datum'|'zahl'|'auswahl'|'schalter', optionen?, wert?}], {ok='Speichern'}) -> Promise<werte|null>`.
  - `SZ.UI.leer(text)` (Hinweis bei leeren Listen), `SZ.UI.datum(iso) -> 'TT.MM.JJJJ'`.
- `src/app.js`: `window.addEventListener('load')`: `await SZ.DB.oeffne(window.SZ_TEST ? 'spielzettel-test' : 'spielzettel')`, `navigator.storage?.persist?.()`, `SZ.UI.start()`, Standardroute `#/gegner`. In Tests wird `SZ.app()` von Hand aufgerufen (kein Autostart bei `SZ_TEST`).

- [ ] **Schritt 1:** `tests/t-ui.js`: `UI: start rendert Tableiste mit 4 Tabs`, `UI: gehe('#/spiele') markiert Tab Spiele aktiv`, `UI: frage löst mit Wert der getippten Option auf`, `UI: formular liefert eingegebene Werte`, `UI: toast erscheint und verschwindet`. Testseite enthält `<div id="app"></div>`.
- [ ] **Schritt 2:** Testlauf ui → FAIL.
- [ ] **Schritt 3:** `src/ui.js`, `src/app.js`, Grundstil in `src/app.css`. **Farbschema nach den Trikots von Bennys Mannschaft** (Foto in `docs/trikots.jpg`): Feldspieler Königsblau mit Gelb, Torhüter Grün, Hintergrund Dunkelblau mit Sechseckmuster.
  - Variablen: `--blau #1f5fc4` (Akzent, aktive Tabs, Knöpfe), `--blau-dunkel #123b73` (Kopf, Tableiste), `--gelb #f3c62e` (Hervorhebung, gewählte Nummer, Zähler), `--gruen #2fb457` (alles, was Torhüter betrifft: Torhüter-Block, Parade, Torhüter-Kachel), `--bg` hell `#eef3fa` / dunkel `#0d2747`, `--fg` hell `#10233f` / dunkel `#eaf0f8`, `--karte` hell `#ffffff` / dunkel `#153a6b`.
  - Ergebnisfarben in Punktewolke und Kacheln: `--tor #f3c62e` (Gelb = Treffer des Werfers), `--gehalten #2fb457` (Grün = Torhüter), `--vorbei #9aa7b8`, `--geblockt #1f5fc4`, `--alu #ff8c42`. Legende immer dabei, Formen je Wurfart wie Task 5, damit es ohne Farbe lesbar bleibt.
  - Kopfbereich mit dezentem Sechseckmuster (SVG-Pattern, `opacity .12`), kein Vereinslogo, kein Sponsorenschriftzug.
  - Dunkelmodus über `prefers-color-scheme`; Tableiste `position:fixed; bottom:0; padding-bottom:env(safe-area-inset-bottom)`; Knöpfe min 44 px.
  - Foto nach `docs/trikots.jpg` kopieren (aus `C:\Users\gaert\.claude\uploads\7aab365d-dbb1-46c3-9321-a93baca79db8\ca5a9ab9-image.jpg`); Datei in `.gitignore`, weil Personen abgebildet sind und das Repo öffentlich wird.
- [ ] **Schritt 4:** Testlauf → PASS; außerdem `bash build.sh` und `index.html` im Browser öffnen (`tests/serve.ps1`, `http://localhost:8767/`): vier Tabs sichtbar, leere Seiten mit Platzhaltertext.
- [ ] **Schritt 5:** Commit „Oberflächengerüst: Router, Tabs, Dialoge“.

---

### Task 7: Mehr – Mannschaften, Kader, Sicherung (`mehr.js`)

**Files:**
- Create: `src/mehr.js`, `tests/t-mehr.js`
- Modify: `tests/ui.html`, `src/app.css`

**Interfaces:**
- Consumes: `SZ.DB`, `SZ.Daten.exportiere`, `SZ.Daten.pruefeDatei`, `SZ.UI`.
- Produces (`SZ.Mehr`):
  - Seite `#/mehr`: Kurzname (Eingabe, `einstellung('von')`), Liste Mannschaften (eigene zuerst, Knopf „Neue Mannschaft“ → `formular` Name + Schalter eigene), Sicherung („Sicherung teilen“, „Sicherung einlesen“ mit Datei-Input; einlesen fragt „Alles ersetzen“ / „Hinzufügen“ / Abbrechen, bei Ersetzen zweite Nachfrage), Speicherstatus (beständig ja/nein/unbekannt, Spiele, belegt in MB; Warnung wenn `nurSpeicher` oder `bestaendig===false`), Installationshinweis, Version (`SZ.VERSION`, von `build.sh` gesetzt).
  - Seite `#/mehr/mannschaft/:id`: Name ändern, Spielerliste (Nummer, Name, TW, Position, Arm), „Spieler hinzufügen“, Spieler bearbeiten/löschen, **Zusammenführen** (zwei Spieler ankreuzen → Knopf; `SZ.Mehr.fuehreSpielerZusammen(mannschaft, spiele, behaltenId, wegId) -> {mannschaft, spiele}` schreibt Ereignisse um und vereint `notizen`), Mannschaft löschen (mit Nachfrage, nur wenn kein Spiel darauf verweist, sonst Hinweis).
  - `SZ.Mehr.teileDateien(files:File[]) -> Promise<'geteilt'|'heruntergeladen'>`: `navigator.canShare({files})` → `share`, sonst Download je Datei per `<a download>`. `SZ.Mehr.teileDatei(obj, name)` verpackt ein JSON-Objekt als `File` (`application/json`) und ruft `teileDateien`. Wird von Spiele und Druck mitbenutzt.
  - Trennen eines fälschlich zusammengeführten Spielers geschieht über die Wurfliste (Task 8, „Ändern“ → anderer Werfer); kein eigener Knopf.
  - `SZ.Mehr.leseDatei(file) -> Promise<object>` (JSON parsen, `pruefeDatei`, bei Fehler `throw new Error(fehler.join('\n'))`).

- [ ] **Schritt 1:** `tests/t-mehr.js`: `Mehr: neue Mannschaft anlegen erscheint in Liste`, `Mehr: Spieler hinzufügen und in Kaderliste sehen`, `Mehr: fuehreSpielerZusammen schreibt spielerId in Würfen um und vereint Notizen`, `Mehr: Mannschaft mit Spiel lässt sich nicht löschen`, `Mehr: leseDatei mit kaputtem JSON wirft verständlichen Fehler`, `Mehr: Speicherstatus zeigt Anzahl Spiele`, `Mehr: Sicherung einlesen (Hinzufügen) erhöht Spielezahl`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/mehr.js` implementieren, Stil ergänzen.
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Mehr: Mannschaften, Kader, Zusammenführen, Sicherung“.

---

### Task 8: Wurfbild-Erfassung (`analyse.js`)

**Files:**
- Create: `src/analyse.js`, `tests/t-analyse.js`
- Modify: `tests/index.html` (lädt `analyse.js` für Gestentests), `tests/ui.html`, `src/app.css`

**Interfaces:**
- Consumes: `SZ.Grafik.feld/tor/svgZuFeld/svgZuTor`, `SZ.Daten.neuerWurf/ergebnisAusZiel`, `SZ.DB`, `SZ.UI`.
- Produces (`SZ.Analyse`):
  - `erkenneGeste(punkte:[{x,y}] in Feldkoordinaten 0–1, pxProEinheit) -> {art:'tipp', pos}|{art:'wisch', pos, laufweg}`: Gesamtstrecke < 12 px → `tipp` mit `pos` = erster Punkt; sonst `wisch`, `laufweg` = Punkte auf max. 24 geglättet (jeden n-ten, Anfang und Ende behalten), `pos` = letzter Punkt; Punkte außerhalb 0–1 werden auf 0–1 begrenzt.
  - `glaette(punkte, max=24) -> punkte`.
  - Seite `#/analyse/:spielId` (vollbild): Zustand `{spiel, werfende:mannschaftId, gewaehlteNummer, offen:{pos, laufweg}|null, letzter:wurfId|null}`.
    - Nummernleiste: Spieler der werfenden Mannschaft nach Nummer, „+“ → `formular` Nummer/Name/Position/Arm, legt Spieler in der Mannschaft an und speichert sie.
    - Feld: Pointer-Events (`pointerdown/move/up`, `setPointerCapture`, `touch-action:none`) → `erkenneGeste` → `offen` gesetzt, Markierung sichtbar. Knöpfe „7 m“ (`pos {x:.5,y:.72}`, `situation '7m'`) und „Gegenstoß“ (`pos {x:.5,y:.3}`, `situation 'tempo'`).
    - Tor: Tipp → `ziel` (über `svgZuTor`), Pfosten/Latte-Treffer bei Tipp auf den Rahmen (±6 px) → `alu`; speichert Wurf, wenn `gewaehlteNummer` und `offen` gesetzt (sonst Toast „Erst Werfer und Wurfposition“), `ergebnis` = `ergebnisAusZiel`; Knöpfe „geblockt“ (`ziel null, ergebnis 'geblockt'`) und „nicht erkennbar“ (`ziel null`). Nach Speichern: Blitz-Animation, `offen=null`, `letzter`=neuer Wurf, Zähler hochgezählt.
    - Optionale Leiste (aufklappbar, wirkt auf `letzter`): Ergebnis, Wurfart, Finte, Situation, Wurfarm, Halbzeit, Minute, Torhüter (Spieler der anderen Mannschaft mit `torhueter`).
    - Knöpfe: Rückgängig (löscht `letzter`, danach vorletzter), Liste (Seite mit allen Würfen, Ändern öffnet Leiste für diesen Wurf, Löschen), Umschalter werfende Mannschaft (nur wenn zweite Mannschaft gesetzt), Fertig (→ `#/gegner/:gegnerId`).
    - Jeder Wurf wird sofort mit `speichereSpiel` gesichert.
  - `SZ.Analyse.neueAnalyse(gegnerId?) -> Promise<spielId|null>`: `formular` Datum (heute), Gegner (Auswahl Mannschaften `eigene=false` + „Neuer Gegner…“), zweite Mannschaft (optional, Auswahl aller), Quelle, Saison; legt `neuesSpiel({art:'analyse', von: einstellung('von')})` an; `heimId` = Gegner.

- [ ] **Schritt 1:** `tests/t-analyse.js` (unit): `erkenneGeste: 3 Punkte innerhalb 5 px → tipp`, `erkenneGeste: 40 Punkte über 200 px → wisch mit ≤ 24 Laufwegpunkten, pos = letzter`, `erkenneGeste: Punkt außerhalb wird auf 0–1 begrenzt`, `glaette behält Anfang und Ende`. (ui): `Analyse: Nummer + Feldtipp + Tortipp speichert Wurf mit ergebnis null`, `Analyse: Tortipp im Rand → ergebnis vorbei`, `Analyse: geblockt speichert ziel null und ergebnis geblockt`, `Analyse: Tortipp ohne Werfer speichert nichts und zeigt Toast`, `Analyse: Rückgängig entfernt letzten Wurf aus DB`, `Analyse: Leiste setzt wurfart auf letzten Wurf`, `Analyse: Wisch über Feld erzeugt laufweg mit ≥ 2 Punkten`. Pointer-Events per `dispatchEvent(new PointerEvent(...))` mit `clientX/Y` aus `getBoundingClientRect`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/analyse.js` implementieren, Stil (Feld und Tor füllen die Breite, Leiste unten, Nummernleiste scrollbar).
- [ ] **Schritt 4:** Testlauf → PASS. Handprobe im Browser mit Gerätesimulation (Edge-Entwicklerwerkzeuge, iPhone-Größe): drei Tipps speichern einen Wurf.
- [ ] **Schritt 5:** Commit „Wurfbild-Erfassung: Nummer, Feld mit Laufweg, Tor“.

---

### Task 9: Gegner und Vorbereitungsansicht (`gegner.js`)

**Files:**
- Create: `src/gegner.js`, `tests/t-gegner.js`
- Modify: `tests/ui.html`, `src/app.css`

**Interfaces:**
- Consumes: `SZ.Auswertung.werferUebersicht/wurfbild/filtereWuerfe`, `SZ.Grafik.tor/feld/legende`, `SZ.Analyse.neueAnalyse`, `SZ.DB`, `SZ.UI`.
- Produces (`SZ.Gegner`):
  - Seite `#/gegner`: Liste der Mannschaften `eigene=false` mit Anzahl Analysen und letztem Datum, Knopf „Neue Analyse“ (→ `neueAnalyse()` → `#/analyse/:id`), Knopf „Neuer Gegner“.
  - Seite `#/gegner/:id`: Kopf mit Name; Spielauswahl (Chips je Analyse mit Datum, alle vorgewählt, antippen schaltet um; Zustand in `einstellung('gegner.<id>.spiele')`); Filterleiste (Chips: Ergebnis, Situation, Wurfart, Halbzeit, Zone); Werferliste: je Werfer Zeile mit Nummer, Name, Mini-Tor (`SZ.Grafik.tor` klein), „12 W · 7 T · 58 %“; Knopf „Neue Analyse“ und „Spickzettel“ (→ `SZ.Druck.spickzettel(gegnerId, auswahl, filter)`).
  - Werferkarte (aufklappbar unter der Zeile oder eigene Seite `#/gegner/:id/werfer/:spielerId`): großes Tor mit Punktewolke und Legende, Feld mit Positionen und Laufwegen, Kennzahlen (Zonenprozent als 3×3-Tabelle, Wurfarten, Finten-Anteil, Situationen, Arm, ohne Zielpunkt N), Notizen: fremde als Liste „Name: Text“, eigene editierbar (`textarea`, speichert in `spieler.notizen` unter `von=einstellung('von')`, `geaendert` jetzt).
  - Tipp auf einen Punkt in der Wolke → Toast mit Details („Spiel vom 12.11., 2. HZ 41', Sprungwurf, Tor“).

- [ ] **Schritt 1:** `tests/t-gegner.js` (ui, legt per DB zwei Analysen mit je 3 Würfen für „HSG Beispielhausen“ an): `Gegner: Liste zeigt Gegner mit 2 Analysen`, `Gegner: Seite zeigt Werfer sortiert nach Würfen`, `Gegner: Spiel abwählen halbiert Würfe des Werfers`, `Gegner: Filter ergebnis=tor reduziert Punkte im Tor`, `Gegner: Werferkarte zeigt Zonenprozent-Tabelle mit 9 Zellen`, `Gegner: eigene Notiz speichern landet in spieler.notizen mit von`, `Gegner: fremde Notiz wird angezeigt, nicht editierbar`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/gegner.js` implementieren, Stil (Chips, Karten, Tabelle).
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Gegner: Vorbereitungsansicht mit Spielauswahl, Filtern, Werferkarte, Notizen“.

---

### Task 10: Spiele – Liste, Teilen, Einlesen (`spiele.js`)

**Files:**
- Create: `src/spiele.js`, `tests/t-spiele.js`
- Modify: `tests/ui.html`, `src/app.css`

**Interfaces:**
- Consumes: `SZ.Daten.exportiere/dateiname/planeImport/wendeImportAn`, `SZ.Mehr.teileDatei/leseDatei`, `SZ.DB`, `SZ.UI`.
- Produces (`SZ.Spiele`):
  - Seite `#/spiele`: Suchfeld (Mannschaftsname), Filter-Chips Art (Analyse/Live) und Saison; Liste neueste zuerst: Art-Symbol, Datum, „Heim – Gast“, Ereignisanzahl, `von`, Kennzeichen „eingelesen“ wenn `spiel.eingelesenVon` gesetzt; Tipp → öffnen (`analyse` → `#/analyse/:id`, `live` → `#/live/:id/auswertung`); lange drücken oder „Auswählen“-Modus → Mehrfachauswahl mit „Teilen (N)“ und „Löschen (N)“ (Nachfrage).
  - Knöpfe oben: „Datei einlesen“ (`<input type=file accept=".json,application/json" multiple>`), Drag-and-drop auf die Seite.
  - `SZ.Spiele.einlesen(obj) -> Promise<bericht|null>`: `planeImport`; für jede `unklar`-Mannschaft `frage` mit Kandidaten + „Neu anlegen“; für jedes `vorhanden`-Spiel `frage` „Ersetzen“/„Beide behalten“/„Überspringen“; dann `wendeImportAn`, alles speichern (`ersetzeAlles` nicht nötig: betroffene Mannschaften und Spiele einzeln speichern), eingelesene Spiele bekommen `eingelesenVon = datei.von`; Toast mit Bericht („2 Spiele neu, 1 ersetzt, 5 Spieler zugeordnet“).
  - `SZ.Spiele.teile(spielIds) -> Promise`: `exportiere({mannschaften: beteiligte, spiele, von})`, `teileDatei`.

- [ ] **Schritt 1:** `tests/t-spiele.js`: `Spiele: Liste zeigt Analyse und Live mit Datum`, `Spiele: Suche filtert nach Gegnername`, `Spiele: teile erzeugt Datei mit nur beteiligten Mannschaften` (stub `SZ.Mehr.teileDatei` fängt Objekt ab), `Spiele: einlesen Beispiel in leere DB → 1 Spiel, 2 Mannschaften`, `Spiele: zweites Einlesen → Frage erscheint; „Beide behalten“ → 2 Spiele, Spieleranzahl gleich`, `Spiele: Einlesen mit unklarer Mannschaft fragt mit Kandidaten`, `Spiele: Einlesen kaputter Datei → Fehlerdialog, DB unverändert`, `Spiele: Mehrfachauswahl löschen entfernt beide`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/spiele.js` implementieren.
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Spiele: Datenbankansicht, Teilen, Einlesen mit Nachfragen“.

---

### Task 11: Live-Erfassung und -Auswertung (`live.js`)

**Files:**
- Create: `src/live.js`, `tests/t-live.js`
- Modify: `tests/index.html` (Reduktion), `tests/ui.html`, `src/app.css`

**Interfaces:**
- Consumes: `SZ.Daten.neuesSpiel/neuesLiveEreignis`, `SZ.Auswertung.liveAuswertung`, `SZ.Grafik.verlauf`, `SZ.DB`, `SZ.UI`.
- Produces (`SZ.Live`):
  - Reine Zustandsfunktion `zustand(spiel) -> {eigene, gegner, halbzeit, imTor:spielerId|null, laufend:boolean, startZeit, gespielteSekunden}`: aus `spiel.ereignisse` und `spiel.uhr = {laeuft, startIso, summeSekunden}` berechnet; `gespielteSekunden` = `summeSekunden` + (laeuft ? jetzt − start : 0). `tor` eigener Wurf → `eigene+1`; `gegentor` → `gegner+1`; `wechsel` setzt `imTor`; `halbzeit` setzt `halbzeit=2`.
  - `fuegeEreignisHinzu(spiel, teil) -> spiel` (setzt `halbzeit/minute/sekunde` aus `zustand`), `entferneLetztes(spiel) -> spiel`.
  - `SZ.Live.neuesSpiel() -> Promise<spielId|null>`: `formular` eigene Mannschaft (Auswahl `eigene=true`; fehlt eine → Hinweis und Sprung zu Mehr), Gegnername (Text), Datum, Heim/Auswärts; danach Kaderseite: Spieler ankreuzen (`spiel.kader = [spielerId]`), Torhüter im Tor wählen (erstes `wechsel`-Ereignis).
  - Seite `#/live/:spielId` (vollbild): Kopf (Spielstand groß, „1. HZ“/„2. HZ“, Uhr mm:ss mit Start/Pause, Rückgängig, Halbzeit-Knopf, Fertig → Auswertung); Torhüter-Block (Name, „Parade“, „Gegentor“, „Wechsel“ → Auswahl anderer Torhüter im Kader); nach Parade/Gegentor Positionsschnellwahl (5 Chips) 3 s sichtbar, Tipp setzt `position` des letzten Ereignisses; Spieler-Raster (Feldspieler des Kaders, 3 Spalten, Nummer groß, Name klein, Zähler „T/W · F · Strafen“); Tipp → Aktionsleiste für diesen Spieler: Tor, gehalten, vorbei, geblockt, Fehler, 2 min, gelb, rot; nach Wurf Positionsschnellwahl; Ereignisliste aufklappbar (Zeit, Spieler, Art, Löschen). Speichern nach jedem Ereignis.
  - Seite `#/live/:spielId/auswertung`: Tabellen aus `liveAuswertung` (Spieler, Torhüter, Gesamt), Verlaufslinie, Knöpfe „Weiter erfassen“, „Drucken“, „Teilen“.

- [ ] **Schritt 1:** `tests/t-live.js` (unit): `zustand: Tor und Gegentor zählen`, `zustand: wechsel setzt imTor`, `zustand: Uhr summiert bei Pause`, `fuegeEreignisHinzu setzt minute aus Uhr`, `entferneLetztes nach gegentor stellt Spielstand zurück`, `entferneLetztes nach wechsel stellt vorherigen Torhüter zurück`. (ui): `Live: Spielerkachel → Tor erhöht Spielstand und Zähler`, `Live: Parade dann Positionschip setzt position`, `Live: Positionschips verschwinden nach 3 s` (mit `until`), `Live: Rückgängig entfernt letztes Ereignis aus DB`, `Live: Auswertung zeigt Torhüterquote`.
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/live.js` implementieren; Uhr per `setInterval(…,500)` nur Anzeige, Wahrheit sind Zeitstempel.
- [ ] **Schritt 4:** Testlauf → PASS.
- [ ] **Schritt 5:** Commit „Live: Erfassung mit Uhr, Torhüter-Block, Spieler-Raster, Auswertung“.

---

### Task 12: Spickzettel – Druck und Bild (`druck.js`)

**Files:**
- Create: `src/druck.js`, `tests/t-druck.js`
- Modify: `src/app.css` (`@media print`), `tests/ui.html`

**Interfaces:**
- Consumes: `SZ.Auswertung.werferUebersicht`, `SZ.Grafik.tor/feld`, `SZ.Mehr.teileDatei`, `SZ.UI`.
- Produces (`SZ.Druck`):
  - `spickzettelHtml(gegner, spiele, filter) -> HTMLElement`: Seite 1 Übersicht (Gegnername, Spiele, Tabelle aller Werfer: Nummer, Name, Würfe, Tore, Quote, Mini-Tor, bevorzugte Zone, Kurznotiz), danach je Werfer eine Seite (`page-break-before`) mit großer Karte wie Task 9.
  - `spickzettel(gegnerId, spielIds, filter)`: öffnet Ansicht `#/druck/:gegnerId` (vollbild, Knöpfe „Drucken / Als PDF“ → `window.print()`, „Als Bild teilen“, „Zurück“).
  - `alsBild(element, {breite=1080}) -> Promise<Blob>`: Element in `<foreignObject>` eines SVG serialisieren (Stile inline über `getComputedStyle` der relevanten Eigenschaften oder `app.css`-Text einbetten), per `Image` auf Canvas zeichnen, `canvas.toBlob('image/png')`; je Werferseite ein Bild, Übersicht ein Bild; Übergabe an `SZ.Mehr.teileDateien` (mehrere PNG-`File`s, Namen `Spickzettel-<Gegner>-<N>.png`).
  - Druck-Stylesheet: Tableiste, Kopf und Knöpfe `display:none`, Hintergrund weiß, Schrift schwarz, SVG-Farben erhalten (`print-color-adjust: exact`).
  - Live-Auswertung (Task 11) nutzt dasselbe Druck-Stylesheet („Drucken“ dort → `window.print()`).

- [ ] **Schritt 1:** `tests/t-druck.js`: `Druck: spickzettelHtml hat Übersicht plus eine Seite je Werfer`, `Druck: Übersichtstabelle enthält Quote in Prozent`, `Druck: alsBild liefert PNG-Blob > 1000 Bytes`, `Druck: Ansicht blendet Tableiste im Print-Stylesheet aus` (prüft `matchMedia` nicht; stattdessen Regel in `document.styleSheets` suchen).
- [ ] **Schritt 2:** Testlauf → FAIL.
- [ ] **Schritt 3:** `src/druck.js` implementieren.
- [ ] **Schritt 4:** Testlauf → PASS. Handprobe: Edge „Drucken → Als PDF speichern“ aus `http://localhost:8767/` ergibt lesbare Seiten.
- [ ] **Schritt 5:** Commit „Spickzettel: Druckansicht und Bild-Export“.

---

### Task 13: PWA, Icons, LIESMICH mit Dateiformat und Claude-Anleitung

**Files:**
- Create: `icon.html`, `icons.sh`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`
- Modify: `LIESMICH.md`, `build.sh` (setzt `SZ.VERSION` in `app.js`-Abschnitt: `sed` auf Platzhalter `__VERSION__`), `sw.js`, `src/shell.html`

- [ ] **Schritt 1:** `icon.html`: königsblauer Hintergrund (`#1f5fc4`) mit Sechseckmuster, weißes Handballtor-Piktogramm, gelber Punkt (`#f3c62e`) oben links im Tor, grüner Torhüter-Strich in der Mitte; `theme_color` in Manifest und Shell auf `#123b73`, `background_color #0d2747`; `icons.sh` aus Durak kopieren; `bash icons.sh` → drei PNGs > 0 Bytes.
- [ ] **Schritt 2:** `bash build.sh` → `index.html`; Service Worker in `tests/serve.ps1`-Lauf prüfen: Seite laden, Server stoppen, neu laden → App startet aus dem Cache (Handprobe im Browser, Ergebnis im Commit-Text notieren).
- [ ] **Schritt 3:** `LIESMICH.md` vollständig: Zweck, Bedienung (Gegner/Live/Spiele/Mehr in Schritten), Aufbau-Tabelle, **Dateiformat v1** (alle Felder mit Typ und erlaubten Werten, Koordinatenkonvention, `ziel:null`, Notizen je Ersteller, Zusammenführregeln beim Einlesen: Mannschaft per Name, Spieler per Nummer+Name, lokal gewinnt, leere Felder werden gefüllt), **Anleitung für Claude** („Aus einem Spielvideo eine Datei erzeugen“: Pflichtfelder, Werte, IDs weglassen, Unsicherheit als `notiz` je Wurf, Beispiel `docs/beispiel.spielzettel.json`, Prüfung: Datei in der App einlesen zeigt Fehler mit Ort), Bauen/Testen, Veröffentlichung (geplant: `BWieBenny/spielzettel`, GitHub Pages; **noch nicht angelegt**), Entscheidungen (Zonen, Ergebnis aus Rahmen, Gegentor bei leerem Tor = Torhüter `null`, Uhr über Zeitstempel).
- [ ] **Schritt 4:** Gesamtlauf `tools\test.ps1 -Suite alle` → 0 fehlgeschlagen.
- [ ] **Schritt 5:** Commit „PWA fertig: Icons, Service Worker, LIESMICH mit Dateiformat und Claude-Anleitung“.
- [ ] **Schritt 6:** `CLAUDE.md` im Hauptordner `WorkWorkWork`: Zeile für `Apps\Spielzettel` in der Projektliste ergänzen (ein Satz: Zweck, Quellen `src`, Build `build.sh`, Test `tools\test.ps1`, Regeln `LIESMICH.md`, Repo noch offen). Danach `graphify update .` im Hauptordner.
- [ ] **Schritt 7:** Benny fragen, ob das Repo `BWieBenny/spielzettel` angelegt und auf GitHub Pages veröffentlicht werden soll. **Nicht ohne Ja.**
