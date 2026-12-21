#!/usr/bin/env bash
# Rendert icon.html mit Edge headless zu den App-Icons.
set -e
cd "$(dirname "$0")"
E="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
SRC="file:///$(cygpath -m "$PWD/icon.html")"
PROFIL="$(mktemp -d)"
for spec in "512 icon-512.png" "192 icon-192.png" "180 apple-touch-icon.png"; do
  set -- $spec
  rm -f "$2"
  "$E" --headless=new --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$(cygpath -m "$PROFIL")" --window-size=$1,$1 --screenshot="$(cygpath -m "$PWD/$2")" "$SRC" 2>/dev/null || true
  for i in $(seq 1 50); do [ -s "$2" ] && break; sleep 0.2; done
  echo "$2: $(stat -c %s "$2") Bytes"
done
