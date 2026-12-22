# Spielzettel

Eigene Handball-App für Torhüter: **Wurfbildanalyse** gegnerischer Werfer aus Spielaufzeichnungen (Video auf dem Laptop, Handy als Erfassungsblatt) und **Live-Statistik** des eigenen Spiels auf der Bank. Installierbare Web-App aus einer HTML-Datei, läuft offline, Daten bleiben auf dem Gerät; Analysen werden als Datei getauscht (Teilen-Menü, AirDrop, Messenger).

- **Design und Entscheidungen:** `docs/2026-12-21-spielzettel-design.md` (verbindlich)
- **Bauplan:** `docs/superpowers/plans/2026-12-21-spielzettel.md`
- **Beispieldatei (fiktive Namen):** `docs/beispiel.spielzettel.json`
- **Musterspiel (echtes Spiel HSG Schönbuch – HC Schmiden vom 19.12.2026, 93 Torwürfe, nur Rückennummern, keine Spielernamen):** `docs/musterspiel.spielzettel.json`, in der App unter **Mehr → Musterspiel laden**; aus der Videoanalyse vom 22.12.2026 (Bennys Entscheidung, Rohdaten lagen nur im Sitzungs-Scratchpad). `build.sh` bettet die Datei zusätzlich in `index.html` ein (`<script type="application/json" id="musterspiel-daten">`), damit der Knopf auch in der Einzeldatei ohne Server funktioniert; die Datei aus `docs/` bleibt Rückfall und Quelle
- Farben nach den Trikots: Königsblau `#1f5fc4`, Dunkelblau `#123b73` (Kopf, Tableiste, Sechseckmuster), Gelb `#f3c62e` (Hervorhebung, Tor in der Punktewolke), Grün `#2fb457` (alles Torhüter). Hell- und Dunkelmodus folgen dem System.

## Bedienung

Vier Reiter unten: **Gegner**, **Live**, **Spiele**, **Mehr**.

### Erster Start
1. **Mehr → Kurzname**: deinen Namen eintragen (z. B. „Benny“). Er steht an jeder Datei und jeder Notiz, damit dein Kollege weiß, von wem was kommt.
2. **Mehr → Neue Mannschaft** (eigene): Kader mit Rückennummern anlegen, Torhüter ankreuzen. Gegner lassen sich hier oder direkt bei der ersten Analyse anlegen.
3. Optional **Mehr → Sicherung teilen**: alles als eine Datei sichern (auch zum Umzug auf ein neues Handy).

### Gegner analysieren (Video läuft am Laptop)
1. **Gegner → Neue Analyse**: Datum, Gegner (oder „Neuer Gegner“), optional zweite Mannschaft (wenn du beide Seiten erfasst), Videolink, Saison → **Erfassung starten**.
2. Erfassungsbildschirm (Vollbild, drei Tipps je Wurf):
   - **Nummer** oben antippen (Kachel mit Nummer, Kurzname und der Zahl seiner Würfe in diesem Spiel; das **+** legt einen neuen Spieler mit Nummer und Name an).
   - **Feld**: Tipp = Wurfposition; **Wisch** = Laufweg, der Wurf ist am Ende des Wischs. „7 m“ und „Gegenstoß“ daneben setzen feste Position und Situation.
   - **Tor** (volle Breite): Tipp = Zielpunkt, der neue Punkt poppt kurz auf. Der graue Rand um das Tor ist „vorbei“; ein Tipp auf den roten Rahmen ist Pfosten/Latte. „geblockt“ und „nicht erkennbar“ unter dem Tor speichern den Wurf ohne Zielpunkt.
   - Jeder Wurf wird sofort gespeichert. Die Leiste „Letzter Wurf“ direkt über dem Fuß klappt die optionalen Angaben auf: Ergebnis, Wurfart, Finte, Wurfarm, Situation, Halbzeit/Minute, Torhüter, Notiz.
   - **Rückgängig** entfernt den letzten Wurf, **Liste** zeigt alle Würfe (ändern, löschen), **Werfer:** schaltet die werfende Mannschaft um, **Fertig** führt zur Vorbereitung.
3. **Gegner → Mannschaft**: Vorbereitungsansicht. Oben die Spiele dieses Gegners (an- und abwählbar, Auswahl bleibt gespeichert), darunter die zugeklappte Zeile **Filter** (antippen öffnet Ergebnis, Situation, Wurfart, Halbzeit, Wurfposition; die Zeile zeigt „n aktiv“ und „✕ löschen“, aktive Filter wirken auch zugeklappt und im Spickzettel), dann die Werfer sortiert nach Anzahl der Würfe mit Mini-Tor und den Kacheln Würfe / Tore / Quote. Antippen öffnet die **Werferkarte** mit Umschalter **Tor** (Punktewolke: Farbe = Ergebnis, Form = Wurfart, Ring = Finte) / **Feld** (Positionen und Laufwege); die Legende nennt nur, was vorkommt. Darunter Zielbereich-Prozente (3×3), Wurfarten, Finten-Anteil, Situationen, Wurfarm, Notizen. Tipp auf einen Punkt zeigt Spiel, Minute und Details.
4. **Spickzettel**: Druckansicht mit Übersichtsseite (alle Werfer) und einer Seite je Werfer. „Drucken / Als PDF“ nutzt den Druckdialog des Geräts, „Als Bild teilen“ erzeugt je Seite ein PNG fürs Teilen-Menü (z. B. an den Kollegen, der keine App hat).

### Live-Statistik (eigenes Spiel, eine Person erfasst)
1. **Live → Neues Spiel**: Gegner, Datum, Schalter **Heimspiel** (aus = auswärts, dann steht der Gegner links im Spielstand) → **Weiter** → Kader ankreuzen (alle vorgewählt, Torhüter grün) und unten **Im Tor zu Beginn** wählen → **Spiel starten**.
2. Erfassungsbildschirm: oben Spielstand, Halbzeit, Uhr (**Start/Pause**; Tipp auf die Uhr stellt sie), **2. Halbzeit** setzt die Uhr auf 30:00.
   - Grüner Block: große Knöpfe **Parade** und **Gegentor** sowie **Wechsel** (Torhüter) für den, der gerade im Tor steht, mit seinen Paraden, Gegentoren und Quote.
   - Drei Kacheln je Reihe für die Feldspieler: Tipp öffnet die Aktionsleiste mit **Tor, gehalten, vorbei, Pfosten, geblockt, Fehler, 2 min, gelb, rot**. Die Kachel zeigt Tore/Würfe, Fehler, Zeitstrafen, Karten.
   - Nach Wurf, Parade oder Gegentor erscheinen drei Sekunden lang Positions-Chips (Außen, Rückraum, Kreis, 7 m, Gegenstoß); antippen ist optional.
   - Zeile **Zuletzt** über dem Fuß zeigt die letzte Aktion; **Ändern** öffnet Ergebnis, Position, anderen Spieler oder Löschen. Dasselbe **Ändern** gibt es in der **Ereignisse**-Liste; **Rückgängig** entfernt die letzte Aktion, **Fertig** öffnet den Spielbericht.
3. **Spielbericht**: Endstand, Verlauf, Torhüter mit Quote (Paraden ÷ (Paraden + Gegentore)) und Aufteilung nach Position, Feldspieler mit Wurfquote, Fehlern, Strafen. **Drucken** nutzt den Druckdialog, **Teilen** die Datei, **Weiter erfassen** geht zurück.

### Spiele (Datenbank) und Austausch
- Liste aller Analysen und Live-Spiele mit Suche (Mannschaft, Ersteller) und Filtern (Art, Saison). Tipp öffnet die Analyse bzw. den Spielbericht; ⇪ teilt das Spiel als Datei, ✕ löscht.
- **Datei einlesen** (auch mehrere; am Laptop per Ziehen und Ablegen). Auf dem iPhone kommt eine Datei aus Nachrichten/Mail über „Teilen → In Dateien sichern“ und dann hier über „Datei einlesen“ hinein.
- **Auswählen**: mehrere Spiele in eine Datei teilen oder gemeinsam löschen.
- Beim Einlesen fragt die App nur, wenn etwas unklar ist: gleiches Spiel schon vorhanden (**Ersetzen / Beide behalten / Überspringen**), Mannschaft nicht eindeutig (Kandidaten oder **Neu anlegen**).

### Mehr
Kurzname, **Darstellung** (System / Hell / Dunkel; Spickzettel bleiben immer hell), Mannschaften und Kader (Spieler anlegen, bearbeiten, zwei Einträge **zusammenführen**, wenn dieselbe Person doppelt ist), **Sicherung teilen** (alle Daten in einer Datei) und **Sicherung einlesen** (Hinzufügen oder alles ersetzen), Speicherstatus.

## Aufbau

| Datei | Zweck |
|---|---|
| `src/shell.html` | HTML-Gerüst (Marker `<!--CSS-->`, `<!--JS-->`), Service-Worker-Anmeldung |
| `src/app.css` | gesamtes Stylesheet inkl. Druck (`@media print`) |
| `src/daten.js` | `SZ.Daten`: Konstanten, Konstruktoren, Spieler-Gleichheit, Dateiprüfung, Export, Import-Planung und -Anwendung (reine Funktionen) |
| `src/db.js` | `SZ.DB`: IndexedDB `spielzettel` (Stores `mannschaften`, `spiele`), Einstellungen in `localStorage` (`sz.*`), Rückfall auf Arbeitsspeicher |
| `src/auswertung.js` | `SZ.Auswertung`: Zonen, Filter, Wurfbild je Werfer, Werferübersicht, Live-Auswertung |
| `src/grafik.js` | `SZ.Grafik`: SVG für Feld, Tor (Punktewolke), Verlauf, Legenden, Koordinatenumrechnung |
| `src/ui.js` | `SZ.UI`: `el`, Hash-Router, Kopf/Tabs, Toast, Frage, Formular, Dialog |
| `src/analyse.js` | `SZ.Analyse`: Erfassungsbildschirm Wurfbild, Gestenerkennung (Tipp/Wisch), `neueAnalyse` |
| `src/gegner.js` | `SZ.Gegner`: Gegnerliste, Vorbereitungsansicht, Werferkarte, Notizen |
| `src/live.js` | `SZ.Live`: Zustand (Spielstand, Uhr, Torhüter), Erfassung, Spielbericht, `neuesSpiel` |
| `src/spiele.js` | `SZ.Spiele`: Datenbankansicht, `teile`, `einlesen` mit Nachfragen |
| `src/mehr.js` | `SZ.Mehr`: Mannschaften, Kader, Zusammenführen, Sicherung, Datei-Helfer (`teileDateien`, `leseDatei`, `dateiWaehlen`) |
| `src/druck.js` | `SZ.Druck`: Spickzettel-Seiten, Druckansicht `#/druck/:gegnerId`, PNG-Export `alsBild` |
| `src/app.js` | Start: DB öffnen, Routen registrieren, Router starten |
| `build.sh` | baut `index.html` (Shell + CSS + Skripte), setzt Version und Cache-Namen in `sw.js` |
| `sw.js`, `manifest.webmanifest`, `icon.html`, `icons.sh`, `tools/icons.ps1` | PWA: Offline-Cache (index.html netzwerk-zuerst), Manifest, Icons aus `icon.html` per Edge headless |
| `tests/` | `lib.js` (Mini-Testrahmen), `index.html` (Einheitentests), `ui.html` (Oberflächentests), `serve.ps1` (Server), `t-*.js` |
| `tools/test.ps1` | Testlauf: Server + Edge headless, Ergebnis per `POST /ergebnis/<suite>` |

Routen: `#/gegner`, `#/gegner/:id`, `#/analyse/:spielId`, `#/live`, `#/live/:spielId`, `#/live/:spielId/auswertung`, `#/spiele`, `#/mehr`, `#/mehr/mannschaft/:id`, `#/druck/:gegnerId`.

## Dateiformat `version: 1`

Endung `.spielzettel.json`, UTF-8, ein JSON-Objekt:

```json
{ "format": "spielzettel", "version": 1, "exportiert": "ISO-Zeit", "von": "Kurzname",
  "sicherung": false, "mannschaften": [ … ], "spiele": [ … ] }
```

`sicherung: true` kennzeichnet eine Gesamtsicherung (alle Mannschaften, alle Spiele); eine geteilte Analyse enthält nur die beteiligten Mannschaften.

### Mannschaft
| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | Text | zufällige ID; **darf fehlen** (wird beim Einlesen vergeben) |
| `name` | Text | Name, Wiedererkennung ohne Groß/Klein und Mehrfach-Leerzeichen |
| `eigene` | boolean | eigene Mannschaft (Kader für Live) oder Gegner |
| `spieler` | Liste | siehe Spieler |

### Spieler
| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | Text | darf fehlen |
| `nummer` | Zahl | Rückennummer, **Pflicht** |
| `name` | Text | optional, leer erlaubt |
| `torhueter` | boolean | |
| `position` | `LA`, `RL`, `RM`, `RR`, `RA`, `KM` oder `null` | |
| `wurfarm` | `links`, `rechts` oder `null` | |
| `notizen` | Liste von `{ "von": Kurzname, "text": Text, "geaendert": ISO-Zeit }` | eine Notiz je Ersteller |

### Spiel
| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | Text | darf fehlen; vorhandene ID erkennt dasselbe Spiel beim erneuten Einlesen |
| `art` | `analyse` oder `live` | **Pflicht** |
| `datum` | `JJJJ-MM-TT` | **Pflicht** |
| `heimId`, `gastId` | Text oder `null` | IDs der Mannschaften; bei `analyse` ist `heimId` die analysierte Mannschaft |
| `heimName`, `gastName` | Text | Namen (bei `live` ist `gastName` frei, der Gegner braucht keinen Kader) |
| `saison`, `quelle`, `von`, `notiz`, `endstand` | Text | optional; `quelle` z. B. Videolink |
| `eingelesenVon` | Text | setzt die App beim Einlesen (Kurzname aus der Datei) |
| `kader` | Liste von Spieler-IDs | nur `live`: wer dabei war |
| `uhr` | `{ "laeuft": bool, "startIso": ISO-Zeit oder null, "summeSekunden": Zahl }` | nur `live` |
| `ereignisse` | Liste | Würfe (`typ: "wurf"`) oder Live-Ereignisse (`typ: "live"`) |

### Wurf (`typ: "wurf"`, Analyse)
| Feld | Typ | Bedeutung |
|---|---|---|
| `mannschaft` **oder** `mannschaftId` | Text | werfende Mannschaft per Name oder ID, **eines Pflicht** |
| `spielerId` | Text | darf fehlen, dann Zuordnung über `nummer` + `name` |
| `nummer` | Zahl | Rückennummer des Werfers |
| `name` | Text | optional |
| `pos` | `{x, y}` | **Pflicht**, Wurfposition im Feld (siehe Koordinaten) |
| `ziel` | `{x, y}` oder `null` | Zielpunkt im Tor; `null` bei geblockt / nicht erkennbar |
| `alu` | `pfostenL`, `pfostenR`, `latte` oder `null` | Treffer auf den Rahmen |
| `laufweg` | Liste von `{x, y}` | Laufweg vor dem Wurf, letzter Punkt = `pos`; leer erlaubt |
| `ergebnis` | `tor`, `gehalten`, `vorbei`, `alu`, `geblockt` oder `null` | `null` = offen |
| `wurfart` | `sprung`, `schlag`, `heber`, `dreher`, `aufsetzer`, `unterarm`, `fall` oder `null` | |
| `finte` | boolean | Finte vor dem Wurf |
| `situation` | `ueberzahl`, `unterzahl`, `tempo`, `7m`, `sperre`, `positionswechsel`, `frei` oder `null` | |
| `wurfarm` | `links`, `rechts` oder `null` | nur wenn abweichend vom Stamm |
| `halbzeit` | `1`, `2` oder `null` | |
| `minute` | Zahl oder `null` | Spielminute |
| `torhueterId` | Text oder `null` | Torhüter der anderen Mannschaft |
| `notiz` | Text | z. B. „Zielpunkt geschätzt“ |

### Live-Ereignis (`typ: "live"`)
| Feld | Typ | Bedeutung |
|---|---|---|
| `art` | `wurf`, `fehler`, `zeitstrafe`, `gelb`, `rot`, `parade`, `gegentor`, `wechsel`, `halbzeit` | **Pflicht** |
| `spielerId`, `nummer` | | eigener Spieler; bei `parade`/`gegentor` der Torhüter im Tor; bei `wechsel` der neue Torhüter; bei `gegentor` darf er fehlen (leeres Tor) |
| `ergebnis` | wie beim Wurf | nur `art: wurf` |
| `position` | `aussen`, `rueckraum`, `kreis`, `7m`, `gegenstoss` oder `null` | Wurfposition (bei Parade/Gegentor die des Gegners) |
| `halbzeit`, `minute`, `sekunde` | Zahlen | Spielzeit innerhalb der Halbzeit |

### Koordinaten
- **Feld** (Draufsicht, Tor unten): `x` 0 = links, 1 = rechts aus Sicht des Werfers (eine Einheit = 20 m, Pfosten bei `x` 0,425 und 0,575); `y` 0 = 15 m vor dem Tor, 1 = Torlinie (eine Einheit = 15 m). Damit: 6-m-Linie Mitte `y = 0,6`, **7-m-Punkt `{0,5; 0,533}`**, 9 m `y = 0,4`, 4-m-Marke `y = 0,733`. Zonen: Situation `7m` oder Fenster um die 7-m-Marke (`x` 0,45–0,55, `y` 0,503–0,563) → 7 m; `x < 0,2` → Linksaußen, `x > 0,8` → Rechtsaußen; höchstens 7 m vom näheren Pfosten (Torraum plus 1 m) → Kreis; sonst Rückraum links/Mitte/rechts je Fünftel.
- **Tor** (Blick des Werfers auf das Tor): `x` 0 = linker Pfosten, 1 = rechter Pfosten; `y` 0 = Latte, 1 = Boden. Werte außerhalb 0–1 bedeuten „vorbei“ (z. B. `x: 1,1` rechts daneben, `y: -0,1` drüber). Zielbereiche 3×3: oben/Mitte/unten × links/Mitte/rechts je Drittel.

### Zusammenführen beim Einlesen
- **Mannschaft:** per Name (normiert). Genau ein Treffer → zugeordnet; keiner → neu; mehrere oder kein Name → Rückfrage mit Kandidaten.
- **Spieler:** dieselbe Person, wenn Nummer gleich und Namen gleich oder mindestens einer leer. Sonst zwei Spieler. **Lokal gewinnt**, leere Felder (Name, Position, Wurfarm) werden aus der Datei gefüllt, `torhueter` wird gesetzt, nie gelöscht.
- **Notizen:** je Ersteller eine; dieselbe Person (`von`) wird nur durch eine neuere `geaendert`-Zeit überschrieben, fremde Notizen kommen dazu.
- **Spiel:** gleiche `id` schon vorhanden → Frage **Ersetzen** (Ereignisse aus der Datei), **Beide behalten** (Kopie mit neuer ID, Notiz „(Kopie) …“), **Überspringen**. Ohne `id` ist jedes Spiel neu.
- Ereignisse ohne `spielerId` werden über `nummer` + `name` dem Kader zugeordnet; unbekannte Nummern legen den Spieler an. `eingelesenVon` hält fest, von wem die Datei kam.

## Anleitung für Claude: aus einem Spielvideo eine Datei erzeugen

Ziel: eine `.spielzettel.json`, die Benny unter **Spiele → Datei einlesen** auf dem Handy importiert. Vorlage ist `docs/beispiel.spielzettel.json`.

1. **Kopf:** `format: "spielzettel"`, `version: 1`, `von: "Claude"`, `sicherung: false`.
2. **Mannschaften:** die analysierte Mannschaft mit `eigene: false` und allen gesehenen Werfern (`nummer` Pflicht, `name` nur wenn sicher lesbar, sonst `""`); `position`/`wurfarm` nur bei klarer Erkennung. **Keine `id`-Felder** schreiben, die App vergibt sie.
3. **Spiel:** `art: "analyse"`, `datum`, `heimName` = analysierte Mannschaft, `gastName` = Gegner, `quelle` = Videolink, `endstand` wenn bekannt.
4. **Je Wurf** ein Ereignis `typ: "wurf"` mit `mannschaft` (Name), `nummer`, `pos` (Pflicht), `ziel` (oder `null` mit `ergebnis: "geblockt"` bzw. Notiz „nicht erkennbar“), `ergebnis`, nach Möglichkeit `wurfart`, `finte`, `situation`, `halbzeit`, `minute`. Pfosten/Latte: `ergebnis: "alu"` und `alu` setzen, `ziel` auf den Rahmen (`x: 0` / `x: 1` / `y: 0`). Daneben: `ergebnis: "vorbei"` und `ziel` außerhalb 0–1.
5. **Unsicherheit** gehört in `notiz` des Wurfs („Zielpunkt geschätzt, Kamera verdeckt“), nicht in erfundene Werte. Lieber `null` als geraten.
6. **Laufweg** nur, wenn der Anlauf im Video klar sichtbar ist: 3–8 Punkte, letzter = `pos`.
7. **Prüfung:** Die App meldet beim Einlesen jeden Fehler mit Ort („Spiel 1, Wurf 3: ziel.x muss eine Zahl sein“). Nur erlaubte Werte verwenden (Listen oben), Zahlen als Zahlen, nicht als Text.
8. **Datenschutz:** Nur Rückennummern und Namen, die im Video oder Spielbericht öffentlich sind; in Tests und in `docs/beispiel.spielzettel.json` ausschließlich fiktive Namen. Das Musterspiel der App ist seit 22.12.2026 ein echtes Spiel (nur Rückennummern, keine Namen, kein Videolink).
9. **Ablage:** fertige Dateien echter Spiele nach `daten\<Datum> <Gegner>.spielzettel.json` (git-ignoriert, bleibt lokal; nie ins öffentliche Repo). Benny liest sie auf dem Handy unter **Spiele → Datei einlesen** ein.

## Bauen und testen (ohne Node/Python)

```powershell
bash build.sh
powershell -ExecutionPolicy Bypass -File tools\test.ps1              # Einheiten- und Oberflächentests
powershell -ExecutionPolicy Bypass -File tools\test.ps1 -Suite unit  # nur Einheitentests
bash icons.sh                                                        # Icons neu aus icon.html
```

- `tools\test.ps1` startet `tests\serve.ps1` auf Port 8768 (die Vorschau „spielzettel“ in `.claude\launch.json` des Hauptordners nutzt 8767) und öffnet die Testseiten in Edge headless; das Ergebnis kommt per `POST /ergebnis/<suite>` zurück. Tests laufen gegen die IndexedDB `spielzettel-test` und räumen sie auf.
- Vorschau im Browser: `powershell -ExecutionPolicy Bypass -File tests\serve.ps1`, dann `http://localhost:8767/` (App) oder `http://localhost:8767/tests/index.html?only=<Name>` (Einzeltest).
- Neue Oberflächentests: Datei `tests/t-<modul>.js` anlegen und in `tests/ui.html` vor `<!--TESTS-->` eintragen; Helfer `appStart`, `klick`, `knopf`, `formAusfuellen`, `dialogWahl`, `until`.
- `icons.sh` ruft `tools\icons.ps1`: Screenshot von `icon.html` (512 px) mit Edge headless, Verkleinerung per Canvas über den Testserver (kleine Fenster liefert Edge beschnitten).
- Das Musterspiel `docs\musterspiel.spielzettel.json` ist das echte Spiel vom 19.12.2026 (siehe oben); der Service Worker hält die Datei offline vor. Der frühere Generator `tools\musterspiel.ps1` (erfundene Mannschaften) wurde am 22.12.2026 entfernt, damit er das echte Beispiel nicht überschreibt; er steht in der Git-Historie.

## Veröffentlichung

Öffentliches Repo `BWieBenny/spielzettel`, GitHub Pages `https://bwiebenny.github.io/spielzettel/` (Quelle: Branch `main`, Wurzel; angelegt 21.12.2026, wie Durak). Nur ein Push auf `main` erreicht die Handys. Vor jedem Push `build.sh` laufen lassen, damit `index.html` und `sw.js` zum Quellstand passen.

Im Repo liegen nur Quellen, Build, die Beispieldatei mit fiktiven Namen und das Musterspiel (echtes Spiel, nur Rückennummern). `docs/trikots.jpg` (Mannschaftsfoto) ist git-ignoriert. Keine Spieler- oder Gegnernamen echter Spiele und keine Videolinks einchecken; weitere echte Spiele bleiben in `daten\` (git-ignoriert).

Installation auf dem iPhone: Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Updates kommen beim nächsten Start mit Netz (Service Worker lädt `index.html` netzwerk-zuerst).

## Entscheidungen

- **Feld-Koordinate `y = 0` ist 15 m vor dem Tor**, nicht die Mittellinie: 20 px/m in beide Richtungen bei 400×300, Kreisbögen unverzerrt; Würfe von weiter hinten sind selten und liegen dann am oberen Rand.
- **Zonen:** Wurfposition in sechs Bereiche (LA, RL, RM, RR, RA, KM) plus 7 m: Außen nach Fünfteln der Breite (zuerst geprüft, damit Außenwürfe nahe der Torlinie nicht zum Kreis werden), Kreis geometrisch als höchstens 7 m vom näheren Pfosten, 7 m über die Situation oder das Fenster um die Marke; Zielbereiche 3×3 je Drittel.
- **Ergebnis aus dem Rahmen ableiten:** Tipp auf den Torrahmen (±10 Einheiten) setzt `alu` und `ergebnis: "alu"`; Tipp außerhalb des Tors setzt `vorbei`; innerhalb bleibt das Ergebnis offen, bis es in der Leiste gesetzt wird (ein Tipp weniger je Wurf). Ein anderes Ergebnis in der Leiste löscht `alu` wieder; die Chips „Pfosten links/rechts“ und „Latte“ setzen beides und schieben den Zielpunkt auf den Rahmen.
- **Werfer nachträglich änderbar:** Die Leiste „Letzter Wurf“ bietet die Nummern der werfenden Mannschaft; ein falsch getippter Werfer kostet keinen neuen Wurf.
- **Scrollposition bleibt** bei Aktionen auf derselben Seite (Filterchip, Werferkarte auf/zu); nur ein Routenwechsel springt nach oben.
- **Tippflächen:** Chips, kleine Knöpfe und die Uhr sind mindestens 44 px hoch (Test in `tests/t-ui.js`); Nummernkacheln 60 px, Live-Kacheln mindestens 84 px, Parade/Gegentor 56 px.
- **Darstellung** (22.12.2026): `html[data-theme=hell|dunkel]` erzwingt ein Theme, ohne Attribut gilt das Gerät; gespeichert als `sz.theme`, ein Inline-Skript vor dem CSS setzt das Attribut, damit nichts flackert. Alle themeabhängigen Farben sind Variablen; der Dunkel-Block steht in `app.css` zweimal (Medienabfrage und `data-theme`), beide gleich halten. `.druck-seite` setzt alle Variablen auf hell, deshalb sind Druck und PNG im Dunkelmodus hell.
- **Einblenden nur beim Routenwechsel:** `main.inhalt` bekommt die Klasse `wechsel` nur bei neuem Hash, `neu()` auf derselben Seite blendet nicht (sonst flackert jeder Filterchip). `prefers-reduced-motion` schaltet Animationen ab.
- **Vibration beim Wurf** nur, wo `navigator.vibrate` existiert (Android); iPhone-Web-Apps können nicht vibrieren, dort bleibt das Aufpoppen des Punkts die Rückmeldung.
- **Heim/Auswärts** (`spiel.ort`, optional): auswärts steht der Gegner links in Spielstand und Namen (Handball-Konvention Heim:Gast); intern bleibt `eigene:gegner`. Ältere Spiele ohne `ort` gelten als Heimspiel.
- **Filter zugeklappt** gemerkt je Gegner im Speicher der Sitzung (`filterZustand`), Werte wirken unabhängig vom Auf-/Zuzustand.
- **Service Worker wartet höchstens 3 s** auf das Netz, dann startet die App aus dem Cache; die Netzantwort füllt den Cache im Hintergrund.
- **Bild-Export zweistufig:** erst alle PNGs erzeugen, dann teilt ein eigener Tipp „Jetzt teilen“ (iOS verlangt die Nutzeraktion direkt vor dem Teilen-Menü).
- **„Fertig“ im Live-Spiel pausiert die Uhr.**
- **Dateiprüfung:** Ein `mannschaft`-Name in einem Wurf muss in `mannschaften` vorkommen, sonst meldet das Einlesen den Ort (sonst wäre der Wurf unsichtbar).
- **Tipp oder Wisch:** Gesamtstrecke unter 12 px = Tipp, sonst Laufweg (auf höchstens 24 Punkte ausgedünnt).
- **Spielerdaten-Konflikt beim Einlesen:** lokal gewinnt, leere Felder werden gefüllt; nie löschen.
- **Gegentor bei leerem Tor:** `spielerId: null`, zählt für den Spielstand, nicht für eine Torhüterquote.
- **Uhr über Zeitstempel:** `uhr.startIso` + `summeSekunden`, läuft also auch weiter, wenn das Handy gesperrt war; Anzeige tickt alle 250 ms. Halbzeitwechsel setzt die Uhr auf 30:00 und pausiert.
- **Live-Minute** je Halbzeit von 0 gezählt (`minute`, `sekunde`), Verlauf rechnet die zweite Halbzeit ab Minute 30.
- **Jeder Wurf sofort gespeichert** (IndexedDB), kein Entwurfszustand; Rückgängig löscht den letzten Eintrag.
- **Notizen reisen je Ersteller mit** und werden nie überschrieben, außer von derselben Person mit neuerem Stand.
- **Spickzettel als PNG** zusätzlich zum Druck, weil Drucken aus der installierten iPhone-App unsicher ist (SVG `foreignObject` → Canvas, 1080 px breit).
- **Beispieldatei nur mit fiktiven Namen** (öffentliches Repo).
