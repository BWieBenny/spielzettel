# Spielzettel – Optimierung Bedienung und Optik (Kurzentwurf)

Stand: 22.12.2026. Benny: „Optimiere die App. Besser zu bedienen, schöner.“ Entwurf in der Unterhaltung vorgestellt und freigegeben („Passt, leg los“).

## Absicht
Die App ist funktional vollständig (siehe `docs/2026-12-21-spielzettel-design.md`), aber am Handy wirkt sie flach und verschenkt Platz: das Tor in der Erfassung ist klein, die Filter verdecken die Werferliste, die Live-Kacheln sind klein, Fehltipps lassen sich nur löschen. Ziel: weniger Scrollen und größere Tippflächen dort, wo Benny in Echtzeit tippt, klarere Hierarchie und eine ruhigere, wertigere Optik in den Trikotfarben.

## Befund (iPhone-Größe 375×812, mit Musterspiel)
- Erfassung: Tor ≈ 270 px breit, darunter ≈ 170 px leer; Nummernleiste schneidet Namen ab, keine Wurfzahl je Werfer.
- Vorbereitung: Filterblock füllt den ersten Bildschirm, Werfer erst nach Scrollen; Legende zwei Zeilen; Tor und Feld untereinander.
- Live: Kacheln ≈ 80 px, Seite zu zwei Dritteln leer; Ereignisse nur löschbar; kein Heim/Auswärts; Start-Torhüter nicht wählbar.
- Optik: viel Grau, Text und Zahlen gleich gewichtet, keine Rückmeldung beim Tippen, leere Seiten ohne Handlung.

## Ansätze
1. **Feinschliff in der bestehenden Struktur** (gewählt): gleiche Seiten, gleiche Module, gezielte Umbauten je Bildschirm plus Stilsystem (Variablen, Theme). Kleinste Änderung mit größter Wirkung, Tests bleiben weitgehend gültig.
2. Neues Layout mit Bottom Sheets und Gesten (Werferkarte als eigene Route, Filter als Sheet): schöner, aber neue Router-Zustände, mehr Tests, Risiko für Scroll/Zurück-Verhalten.
3. Nur Stil (Farben, Schatten, Typografie): billig, löst die Bedienprobleme nicht.

## Entwurf
1. **Erfassung:** Tor über die volle Breite (Feld bleibt oben mit 7 m/Gegenstoß daneben), „geblockt“ und „nicht erkennbar“ als Reihe unter dem Tor. Nummernkacheln 60 px mit Nummer, Kurzname und Wurfzahl im Spiel. Neuer Punkt im Tor erscheint mit kurzer Aufpop-Animation; Vibration, wo der Browser sie kann (iPhone-Web-Apps können es nicht – **Entscheidung Claude:** nur visuelle Rückmeldung versprechen).
2. **Vorbereitung:** Filter zu einer Kopfzeile zusammengeklappt („Filter“, Zähler aktiver Filter, Pfeil), Zustand je Gegner gemerkt; Werferzeile mit größerem Mini-Tor und drei Zahlenkacheln (Würfe, Tore, Quote); Werferkarte mit Umschalter Tor / Feld, Legende nur mit vorkommenden Ergebnissen und Wurfarten.
3. **Live:** drei Kacheln je Reihe, größer, mit Nummer, Name, Tore/Würfe; Torhüterblock mit großen Parade-/Gegentor-Knöpfen; Zeile „Zuletzt: …“ mit „Ändern“ (Ergebnis, Position, Löschen) über dem Fuß; „Ändern“ auch in der Ereignisliste. Neues Spiel: Schalter „Heimspiel“ (Feld `ort: heim|auswaerts`), Kaderwahl mit Chips „Im Tor“.
4. **Optik überall:** alle Dunkelmodus-Farben als Variablen, Theme Hell/Dunkel/System unter „Mehr → Darstellung“ (`html[data-theme]`, `localStorage sz.theme`); Druckseiten erzwingen helle Grafikfarben; Überschriften größer, Zahlen mit Tabellenziffern; Karten mit zweistufigem Schatten; Seiteninhalt blendet beim Wechsel kurz ein; leere Seiten mit Hinweis und Knopf.

## Nicht-Ziele
Keine neuen Routen, kein neues Dateiformat (nur optionales Feld `ort`), keine Änderung der Erfassungsgesten, kein Umbau des Druck-Layouts.

## Bauweise
Wie bisher: Vanilla JS, eine HTML-Datei, Tests zuerst (`tools\test.ps1`), Push auf `main` erst nach grüner Suite und Sichtprobe auf Handygröße.
