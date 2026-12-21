# Spielzettel – Testlauf ohne Node/Python: lokaler Server + Edge headless.
# Aufruf: powershell -ExecutionPolicy Bypass -File tools\test.ps1 [-Suite unit|ui|alle]
#   alle (Vorgabe) = unit + ui.
param([ValidateSet('unit', 'ui', 'alle')][string]$Suite = 'alle', [int]$Port = 8768)
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$root = Split-Path -Parent $PSScriptRoot
$suites = if ($Suite -eq 'alle') { @('unit', 'ui') } else { @($Suite) }
$pages = @{ unit = 'tests/index.html'; ui = 'tests/ui.html' }
$limits = @{ unit = 90; ui = 240 }
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$erg = Join-Path $root 'tests\ergebnis'
if (Test-Path $erg) { Remove-Item -Recurse -Force $erg }

if ($suites -contains 'ui') {
  $build = Join-Path $root 'build.sh'
  if (Test-Path $build) {
    & bash $build | Out-Host
    if ($LASTEXITCODE -ne 0) { Write-Output 'Build fehlgeschlagen'; exit 1 }
  }
}

$server = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $root 'tests\serve.ps1'), '-Root', $root, '-Port', $Port)
$up = $false
for ($i = 0; $i -lt 50 -and -not $up; $i++) {
  try { Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/tests/lib.js" -TimeoutSec 2 | Out-Null; $up = $true } catch { Start-Sleep -Milliseconds 200 }
}
if (-not $up) { Write-Output "Server startet nicht (Port $Port belegt?)"; Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue; exit 1 }

$failedTotal = 0
foreach ($s in $suites) {
  $prof = Join-Path $env:TEMP ("spielzettel-edge-" + [guid]::NewGuid().ToString('N'))
  $url = "http://localhost:$Port/$($pages[$s])?auto"
  $eargs = @('--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', "--user-data-dir=$prof", $url)
  $p = Start-Process $edge -PassThru -ArgumentList $eargs
  $file = Join-Path $erg "$s.json"
  $t0 = Get-Date
  while (-not (Test-Path $file) -and ((Get-Date) - $t0).TotalSeconds -lt $limits[$s]) { Start-Sleep -Milliseconds 300 }
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$prof*" } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
  if (-not (Test-Path $file)) { Write-Output "${s}: kein Ergebnis nach $($limits[$s]) s"; $failedTotal++; continue }
  Start-Sleep -Milliseconds 100
  $r = Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Output "${s}: $($r.passed) bestanden, $($r.failed) fehlgeschlagen"
  foreach ($f in $r.fails) { Write-Output "  FEHLER $($f.name)"; Write-Output ("    " + ($f.error -split "`n" | Select-Object -First 4) -join "`n    ") }
  $failedTotal += [int]$r.failed
  try { Remove-Item -Recurse -Force $prof -ErrorAction Stop } catch {}
}
Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
if ($failedTotal -gt 0) { exit 1 } else { exit 0 }
