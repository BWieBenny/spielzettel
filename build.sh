#!/usr/bin/env bash
# Baut index.html aus src/shell.html, src/app.css und den Skripten; setzt Version und Cache-Namen.
# Das Musterspiel (docs/musterspiel.spielzettel.json) wird als <script type="application/json" id="musterspiel-daten"> eingebettet,
# damit index.html auch als Einzeldatei ohne Server vollständig läuft.
set -e
cd "$(dirname "$0")"
VER=$(date +%Y%m%d-%H%M%S)
JS="src/daten.js src/db.js src/auswertung.js src/grafik.js src/ui.js src/analyse.js src/gegner.js src/live.js src/spiele.js src/mehr.js src/druck.js src/app.js"
{
  sed -n '1,/<!--CSS-->/p' src/shell.html | sed '$d'
  echo '<style>'; cat src/app.css; echo '</style>'
  sed -n '/<!--CSS-->/,/<!--JS-->/p' src/shell.html | sed '1d;$d'
  for f in $JS; do
    [ -f "$f" ] || continue
    echo "<script>"; sed "s/__VERSION__/$VER/g" "$f"; echo "</script>"
  done
  if [ -f docs/musterspiel.spielzettel.json ]; then
    echo '<script type="application/json" id="musterspiel-daten">'; sed 's#</#<\\/#g' docs/musterspiel.spielzettel.json; echo; echo '</script>'
  fi
  sed -n '/<!--JS-->/,$p' src/shell.html | sed '1d'
} > index.html
if [ -f sw.js ]; then sed -i "s/^const CACHE=.*/const CACHE='spielzettel-$VER';/" sw.js; fi
echo "index.html gebaut ($VER)"
