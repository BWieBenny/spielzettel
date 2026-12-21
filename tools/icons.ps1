# Spielzettel – App-Icons erzeugen: icon.html mit Edge headless zu icon-512.png rendern,
# daraus icon-192.png und apple-touch-icon.png (180) im Browser per Canvas verkleinern
# (Edge headless liefert bei kleinen Fenstergrößen beschnittene Screenshots).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools\icons.ps1   (oder bash icons.sh)
param([int]$Port = 8769)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$erg = Join-Path $root 'tests\ergebnis'

function Start-Edge([string[]]$zusatz) {
  $prof = Join-Path $env:TEMP ("spielzettel-icon-" + [guid]::NewGuid().ToString('N'))
  $a = @('--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', "--user-data-dir=$prof") + $zusatz
  $p = Start-Process $edge -PassThru -ArgumentList $a
  return @{ Prozess = $p; Profil = $prof }
}
function Stop-Edge($e) {
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$($e.Profil)*" } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
  Remove-Item -Recurse -Force $e.Profil -ErrorAction SilentlyContinue
}

# 1. Großes Icon als Screenshot
$gross = Join-Path $root 'icon-512.png'
Remove-Item $gross -ErrorAction SilentlyContinue
$e = Start-Edge @('--window-size=512,512', "--screenshot=$gross", "file:///$($root -replace '\\','/')/icon.html")
$t0 = Get-Date
while (-not (Test-Path $gross) -and ((Get-Date) - $t0).TotalSeconds -lt 20) { Start-Sleep -Milliseconds 200 }
Start-Sleep -Milliseconds 500
Stop-Edge $e
if (-not (Test-Path $gross)) { Write-Output 'icon-512.png wurde nicht erzeugt'; exit 1 }
Write-Output ("icon-512.png: " + (Get-Item $gross).Length + " Bytes")

# 2. Verkleinern über den Testserver (die Seite schickt das PNG als Base64 an POST /ergebnis/<name>)
if (Test-Path $erg) { Remove-Item -Recurse -Force $erg }
$server = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $root 'tests\serve.ps1'), '-Root', $root, '-Port', $Port)
try {
  $up = $false
  for ($i = 0; $i -lt 50 -and -not $up; $i++) { try { Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/icon-512.png" -TimeoutSec 2 | Out-Null; $up = $true } catch { Start-Sleep -Milliseconds 200 } }
  if (-not $up) { Write-Output "Server startet nicht (Port $Port belegt?)"; exit 1 }
  foreach ($spec in @(@{ g = 192; datei = 'icon-192.png'; name = 'icon-192' }, @{ g = 180; datei = 'apple-touch-icon.png'; name = 'icon-180' })) {
    $ziel = Join-Path $root $spec.datei
    Remove-Item $ziel -ErrorAction SilentlyContinue
    $e = Start-Edge @('--window-size=600,600', "http://localhost:$Port/tools/icon-skalieren.html?groesse=$($spec.g)&name=$($spec.name)")
    $file = Join-Path $erg "$($spec.name).json"
    $t0 = Get-Date
    while (-not (Test-Path $file) -and ((Get-Date) - $t0).TotalSeconds -lt 20) { Start-Sleep -Milliseconds 200 }
    Stop-Edge $e
    if (-not (Test-Path $file)) { Write-Output "$($spec.datei): keine Antwort vom Browser"; exit 1 }
    $b64 = (Get-Content $file -Raw).Trim()
    [IO.File]::WriteAllBytes($ziel, [Convert]::FromBase64String($b64))
    Write-Output ("$($spec.datei): " + (Get-Item $ziel).Length + " Bytes")
  }
} finally {
  Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  if (Test-Path $erg) { Remove-Item -Recurse -Force $erg -ErrorAction SilentlyContinue }
}
