#!/usr/bin/env bash
# Erzeugt die App-Icons (icon-512.png, icon-192.png, apple-touch-icon.png) aus icon.html; Arbeit macht tools/icons.ps1.
set -e
cd "$(dirname "$0")"
powershell -ExecutionPolicy Bypass -File tools/icons.ps1
