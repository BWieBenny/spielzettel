# Erzeugt docs\musterspiel.spielzettel.json: ein Analyse-Spiel HC Musterhausen – SV Beispieltal
# mit 40 Torwürfen je Mannschaft (fiktive Namen). Deterministisch (fester Zufallsstartwert).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools\musterspiel.ps1
$ErrorActionPreference = 'Stop'
$rnd = New-Object System.Random(20261221)
function Zufall([double]$a, [double]$b) { [math]::Round($a + $rnd.NextDouble() * ($b - $a), 3) }
function Pick($liste) { $liste[$rnd.Next($liste.Count)] }
function Chance([double]$p) { $rnd.NextDouble() -lt $p }

$heim = @{ name = 'HC Musterhausen'; eigene = $false; spieler = @(
  @{ nummer = 1;  name = 'Jonas Beispiel';   torhueter = $true;  position = $null; wurfarm = $null },
  @{ nummer = 2;  name = 'Luca Muster';      torhueter = $false; position = 'LA';  wurfarm = 'rechts' },
  @{ nummer = 5;  name = 'Finn Probe';       torhueter = $false; position = 'RL';  wurfarm = 'rechts' },
  @{ nummer = 7;  name = 'Max Mustermann';   torhueter = $false; position = 'RM';  wurfarm = 'rechts' },
  @{ nummer = 9;  name = '';                 torhueter = $false; position = 'RR';  wurfarm = 'links' },
  @{ nummer = 11; name = 'Tim Beispiel';     torhueter = $false; position = 'KM';  wurfarm = 'rechts' },
  @{ nummer = 14; name = 'Paul Platzhalter'; torhueter = $false; position = 'RA';  wurfarm = 'links' },
  @{ nummer = 18; name = 'Noah Vorlage';     torhueter = $false; position = 'RL';  wurfarm = 'rechts' },
  @{ nummer = 23; name = 'Leon Schema';      torhueter = $false; position = 'KM';  wurfarm = 'rechts' }
) }
$gast = @{ name = 'SV Beispieltal'; eigene = $false; spieler = @(
  @{ nummer = 12; name = 'Ben Attrappe';     torhueter = $true;  position = $null; wurfarm = $null },
  @{ nummer = 3;  name = 'Elias Dummy';      torhueter = $false; position = 'LA';  wurfarm = 'rechts' },
  @{ nummer = 4;  name = 'Mats Entwurf';     torhueter = $false; position = 'RL';  wurfarm = 'rechts' },
  @{ nummer = 8;  name = 'Felix Fiktiv';     torhueter = $false; position = 'RM';  wurfarm = 'links' },
  @{ nummer = 10; name = 'Jan Beispielmann'; torhueter = $false; position = 'RR';  wurfarm = 'links' },
  @{ nummer = 13; name = '';                 torhueter = $false; position = 'KM';  wurfarm = 'rechts' },
  @{ nummer = 15; name = 'Moritz Muster';    torhueter = $false; position = 'RA';  wurfarm = 'links' },
  @{ nummer = 19; name = 'David Test';       torhueter = $false; position = 'RM';  wurfarm = 'rechts' },
  @{ nummer = 21; name = 'Henry Vorbild';    torhueter = $false; position = 'RR';  wurfarm = 'rechts' }
) }

# Wurfpositionen je Zone (Feld: x 0–1 = 20 m, y 0 = 15 m vor dem Tor, 1 = Torlinie; Pfosten x 0,425/0,575)
function Pos($zone) {
  switch ($zone) {
    'LA' { @{ x = (Zufall 0.05 0.17); y = (Zufall 0.84 0.95) } }
    'RA' { @{ x = (Zufall 0.83 0.95); y = (Zufall 0.84 0.95) } }
    'RL' { @{ x = (Zufall 0.22 0.38); y = (Zufall 0.34 0.50) } }
    'RM' { @{ x = (Zufall 0.42 0.58); y = (Zufall 0.28 0.45) } }
    'RR' { @{ x = (Zufall 0.62 0.78); y = (Zufall 0.34 0.50) } }
    'KM' { @{ x = (Zufall 0.36 0.64); y = (Zufall 0.62 0.68) } }
    '7m' { @{ x = 0.5; y = 0.533 } }
  }
}
function Wurfart($zone) {
  switch ($zone) {
    'KM' { Pick @('dreher', 'fall', 'aufsetzer', 'sprung') }
    '7m' { Pick @('heber', 'schlag', 'dreher') }
    'LA' { Pick @('sprung', 'sprung', 'dreher') }
    'RA' { Pick @('sprung', 'sprung', 'dreher') }
    default { Pick @('sprung', 'sprung', 'schlag', 'heber', 'unterarm') }
  }
}
# Ergebnis mit Gewichten: Tor 55 %, gehalten 25 %, vorbei 9 %, Alu 5 %, geblockt 6 %
function Ergebnis() { $z = $rnd.NextDouble(); if ($z -lt 0.55) { 'tor' } elseif ($z -lt 0.80) { 'gehalten' } elseif ($z -lt 0.89) { 'vorbei' } elseif ($z -lt 0.94) { 'alu' } else { 'geblockt' } }
function Ziel($ergebnis, $wurfarm) {
  $alu = $null
  switch ($ergebnis) {
    'geblockt' { return @{ ziel = $null; alu = $null } }
    'vorbei'   { $seite = $rnd.Next(3); if ($seite -eq 0) { $z = @{ x = (Zufall -0.18 -0.03); y = (Zufall 0.05 0.9) } } elseif ($seite -eq 1) { $z = @{ x = (Zufall 1.03 1.18); y = (Zufall 0.05 0.9) } } else { $z = @{ x = (Zufall 0.1 0.9); y = (Zufall -0.2 -0.03) } } }
    'alu'      { $alu = Pick @('pfostenL', 'pfostenR', 'latte'); $z = switch ($alu) { 'pfostenL' { @{ x = 0; y = (Zufall 0.1 0.9) } } 'pfostenR' { @{ x = 1; y = (Zufall 0.1 0.9) } } 'latte' { @{ x = (Zufall 0.1 0.9); y = 0 } } } }
    default    { # Tore eher in den Ecken, Paraden eher mittig/halbhoch
      if ($ergebnis -eq 'tor') { $ecke = Chance 0.7 } else { $ecke = Chance 0.3 }
      if ($ecke) { $z = @{ x = $(if (Chance 0.5) { Zufall 0.04 0.22 } else { Zufall 0.78 0.96 }); y = $(if (Chance 0.55) { Zufall 0.04 0.25 } else { Zufall 0.72 0.96 }) } }
      else { $z = @{ x = (Zufall 0.2 0.8); y = (Zufall 0.2 0.8) } }
    }
  }
  @{ ziel = $z; alu = $alu }
}
function Laufweg($pos, $zone) {
  if ($zone -eq '7m' -or -not (Chance 0.4)) { return @() }
  $start = @{ x = [math]::Round([math]::Min(0.98, [math]::Max(0.02, $pos.x + (Zufall -0.25 0.25))), 3); y = [math]::Round([math]::Max(0.02, $pos.y - (Zufall 0.15 0.3)), 3) }
  $mitte = @{ x = [math]::Round(($start.x + $pos.x) / 2 + (Zufall -0.04 0.04), 3); y = [math]::Round(($start.y + $pos.y) / 2, 3) }
  @($start, $mitte, $pos)
}
function Situation($zone, $minute) {
  if ($zone -eq '7m') { return '7m' }
  $z = $rnd.NextDouble()
  if ($z -lt 0.10) { 'ueberzahl' } elseif ($z -lt 0.17) { 'unterzahl' } elseif ($z -lt 0.27) { 'tempo' } elseif ($z -lt 0.33) { 'sperre' } elseif ($z -lt 0.37) { 'positionswechsel' } elseif ($z -lt 0.45) { 'frei' } else { $null }
}

# 40 Würfe je Mannschaft: Zonenverteilung LA 6, RL 8, RM 7, RR 7, RA 5, KM 5, 7m 2
$verteilung = @('LA') * 6 + @('RL') * 8 + @('RM') * 7 + @('RR') * 7 + @('RA') * 5 + @('KM') * 5 + @('7m') * 2
function Wuerfe($team) {
  $feld = @($team.spieler | Where-Object { -not $_.torhueter })
  $minuten = @(); for ($i = 0; $i -lt 40; $i++) { $minuten += 1 + [math]::Floor($i * 59.0 / 40 + $rnd.NextDouble() * 1.4) }
  $zonen = @($verteilung | Sort-Object { $rnd.Next() })
  $liste = @()
  for ($i = 0; $i -lt 40; $i++) {
    $zone = $zonen[$i]
    # Werfer: bevorzugt ein Spieler der Zone (Kreis/Außen), Rückraum gemischt; 7 m: der 7-m-Schütze (erster Rückraum)
    $kand = @($feld | Where-Object { $_.position -eq $zone })
    if ($zone -eq '7m') { $kand = @($feld | Where-Object { $_.position -eq 'RM' })[0] }
    elseif ($zone -in @('RL', 'RM', 'RR') -and (Chance 0.35)) { $kand = @($feld | Where-Object { $_.position -in @('RL', 'RM', 'RR') }) }
    if (-not $kand -or $kand.Count -eq 0) { $kand = $feld }
    $s = Pick @($kand)
    $pos = Pos $zone
    $erg = Ergebnis
    $zt = Ziel $erg $s.wurfarm
    $minute = [int][math]::Min(60, $minuten[$i])
    $liste += [ordered]@{
      typ = 'wurf'; mannschaft = $team.name; nummer = $s.nummer; name = $s.name
      pos = $pos; ziel = $zt.ziel; alu = $zt.alu; laufweg = @(Laufweg $pos $zone)
      ergebnis = $erg; wurfart = (Wurfart $zone); finte = (Chance 0.25); situation = (Situation $zone $minute)
      wurfarm = $(if (Chance 0.6) { $s.wurfarm } else { $null }); halbzeit = $(if ($minute -le 30) { 1 } else { 2 }); minute = $minute; notiz = ''
    }
  }
  $liste
}
$alle = @(Wuerfe $heim) + @(Wuerfe $gast) | Sort-Object { $_.minute }, { $rnd.Next() }
$toreHeim = @($alle | Where-Object { $_.mannschaft -eq $heim.name -and $_.ergebnis -eq 'tor' }).Count
$toreGast = @($alle | Where-Object { $_.mannschaft -eq $gast.name -and $_.ergebnis -eq 'tor' }).Count

function Kader($team) { @($team.spieler | ForEach-Object { [ordered]@{ nummer = $_.nummer; name = $_.name; torhueter = $_.torhueter; position = $_.position; wurfarm = $_.wurfarm; notizen = @() } }) }
$datei = [ordered]@{
  format = 'spielzettel'; version = 1; exportiert = '2026-12-21T20:00:00.000Z'; von = 'Muster'; sicherung = $false
  mannschaften = @([ordered]@{ name = $heim.name; eigene = $false; spieler = (Kader $heim) }, [ordered]@{ name = $gast.name; eigene = $false; spieler = (Kader $gast) })
  spiele = @([ordered]@{
    art = 'analyse'; datum = '2026-12-05'; heimName = $heim.name; gastName = $gast.name; saison = '2026/27'
    quelle = ''; von = 'Muster'; endstand = "${toreHeim}:${toreGast}"
    notiz = 'Musterspiel mit erfundenen Namen und 40 Torwürfen je Mannschaft – zum Ausprobieren der App.'
    ereignisse = @($alle)
  })
}
$json = $datei | ConvertTo-Json -Depth 12 -Compress
# ConvertTo-Json schreibt Umlaute als \uXXXX und Ereignisse auf eine Zeile – beides zurückdrehen
$json = [regex]::Replace($json, '\\u([0-9a-fA-F]{4})', { param($m) [string][char][Convert]::ToInt32($m.Groups[1].Value, 16) })
$json = $json -replace "\},\{", "},`n{"  # je Ereignis eine Zeile (lesbares Diff)
$ziel = Join-Path $PSScriptRoot '..\docs\musterspiel.spielzettel.json'
[IO.File]::WriteAllText((Resolve-Path (Split-Path $ziel)).Path + '\musterspiel.spielzettel.json', $json + "`n", (New-Object System.Text.UTF8Encoding $false))
Write-Host "Geschrieben: $toreHeim`:$toreGast, $(@($alle).Count) Würfe"
