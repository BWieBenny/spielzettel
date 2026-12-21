# Spielzettel

Eigene Handball-App für Torhüter: **Wurfbildanalyse** gegnerischer Werfer aus Spielaufzeichnungen (Video auf dem Laptop, Handy als Erfassungsblatt) und **Live-Statistik** des eigenen Spiels auf der Bank. Installierbare Web-App, eine HTML-Datei, läuft offline, Daten bleiben auf dem Gerät; Analysen werden als Datei getauscht.

- **Design und Entscheidungen:** `docs/2026-12-21-spielzettel-design.md` (verbindlich)
- **Bauplan:** `docs/superpowers/plans/2026-12-21-spielzettel.md`

## Bauen und testen (ohne Node/Python)

```powershell
bash build.sh
powershell -ExecutionPolicy Bypass -File tools\test.ps1              # Einheiten- und Oberflächentests
powershell -ExecutionPolicy Bypass -File tools\test.ps1 -Suite unit  # nur Einheitentests
```

- `tools\test.ps1` startet `tests\serve.ps1` auf Port 8768 (die Vorschau „spielzettel“ nutzt 8767) und öffnet die Testseiten in Edge headless; das Ergebnis kommt per `POST /ergebnis/<suite>` zurück.
- Vorschau im Browser: `powershell -ExecutionPolicy Bypass -File tests\serve.ps1`, dann `http://localhost:8767/` (App) oder `http://localhost:8767/tests/index.html?only=<Name>` (Einzeltest).

## Dateiformat

Folgt (wird mit dem Import/Export beschrieben).
