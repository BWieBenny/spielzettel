# Spielzettel – Optimierung Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die vier im Kurzentwurf festgelegten Umbauten (Erfassung, Vorbereitung, Live, Optik/Theme) mit Tests umsetzen und veröffentlichen.

**Architecture:** Unverändert (Module `SZ.*`, eine HTML-Datei). Stil über CSS-Variablen; Theme per `html[data-theme]`. Keine neuen Routen.

**Tech Stack:** Vanilla JS, CSS, PowerShell-Testserver + Edge headless.

**Spec:** `docs/superpowers/specs/2026-12-22-spielzettel-optimierung-design.md`

## Global Constraints
- Tippflächen ≥ 44 px; bestehende Gesten der Erfassung unverändert.
- Dateiformat v1 bleibt gültig; neues Spielfeld `ort` optional.
- Tests zuerst (RED → GREEN), ganze Suite grün vor Commit, Push nur auf `main` nach `build.sh`.

## Review Focus
- Werferkarte: Umschalter Tor/Feld darf den Punkt-Tipp (Toast) nicht brechen.
- Live „Ändern“: Spielstand muss nach Ergebniswechsel Tor→gehalten stimmen.
- Theme: Druck/PNG bleibt hell, auch bei dunklem Theme.
- Filter zugeklappt: aktive Filter wirken trotzdem auf Werferliste und Spickzettel.
- Nummernleiste: Wurfzahl zählt nur Würfe dieses Spiels und dieser Mannschaft.

### Task 1: Erfassung – Tor groß, Nummernkacheln mit Wurfzahl, Aufpop
Files: `src/analyse.js`, `src/app.css`, `src/grafik.js`, `tests/t-analyse.js`
- [ ] Tests: Tor-Bereich breiter als 90 % der Inhaltsbreite; `.tor-aktionen` enthält „geblockt“ und „nicht erkennbar“; nach einem Wurf zeigt `.nummer .anz` von Nr. 7 „1“; letzter `.punkt` hat Klasse `neu`.
- [ ] Umsetzen, Suite grün, Commit.

### Task 2: Vorbereitung – Filterkopf, Zahlenkacheln, Umschalter Tor/Feld, Legende
Files: `src/gegner.js`, `src/grafik.js`, `src/app.css`, `tests/t-gegner.js`
- [ ] Tests: `.filter-gruppe` erst nach Klick auf `.filter-kopf`; Kopf zeigt „1 aktiv“ nach Filterwahl; Werferzeile hat 3 `.kz-kachel`; Werferkarte zeigt `.karte-feld` erst nach „Feld“; Legende enthält kein „Pfosten/Latte“, wenn kein Alu-Wurf.
- [ ] Umsetzen, Suite grün, Commit.

### Task 3: Live – große Kacheln, Zuletzt/Ändern, Heimspiel, Im-Tor-Wahl
Files: `src/live.js`, `src/app.css`, `tests/t-live.js`, `tests/t-live-unit.js`
- [ ] Tests: Raster hat 3 Spalten; nach „Tor“ zeigt `.zuletzt` „Tor“; „Ändern“ → Chip „gehalten“ → Spielstand 0:0; Ereignisliste hat „Ändern“; Formular hat Schalter `heimspiel`, Spiel bekommt `ort`; Kaderwahl `.im-tor-wahl .chip` wählt Nr. 12.
- [ ] Umsetzen, Suite grün, Commit.

### Task 4: Optik – Variablen, Theme, Einblenden, leere Seiten, Druck hell
Files: `src/app.css`, `src/ui.js`, `src/mehr.js`, `src/spiele.js`, `src/gegner.js`, `src/live.js`, `tests/t-ui.js`, `tests/t-mehr.js`
- [ ] Tests: `SZ.UI.theme('dunkel')` setzt `data-theme` und `localStorage`; Mehr zeigt Chips System/Hell/Dunkel; `.inhalt` hat Animation; `SZ.UI.leer(text,{knopf})` rendert Knopf; `.druck-seite` hat helle `--feld-boden`.
- [ ] Umsetzen, Suite grün, Commit.

### Abschluss
- [ ] LIESMICH (Bedienung, Entscheidungen), Sichtprobe Handygröße, `build.sh`, Push `main`, Pages prüfen.
