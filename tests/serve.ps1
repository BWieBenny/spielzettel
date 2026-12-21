# Lokaler Testserver für die App und die Testseiten (kein Python/Node nötig).
# Aufruf: powershell -ExecutionPolicy Bypass -File tests\serve.ps1
# Danach: http://localhost:8767/tests/ (Tests) bzw. http://localhost:8767/ (App)
# POST /ergebnis/<name> schreibt den Body nach tests\ergebnis\<name>.json (für tools\test.ps1).
param([string]$Root = (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)), [int]$Port = 8767)
$Root = [IO.Path]::GetFullPath($Root)
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
"Server läuft: http://localhost:$Port/"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ($ctx.Request.HttpMethod -eq 'POST' -and $path -match '^ergebnis/([a-z0-9-]+)$') {
      $name = $Matches[1]
      $reader = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
      $body = $reader.ReadToEnd()
      $dir = Join-Path $Root 'tests\ergebnis'
      [IO.Directory]::CreateDirectory($dir) | Out-Null
      [IO.File]::WriteAllText((Join-Path $dir "$name.json"), $body, (New-Object Text.UTF8Encoding($false)))
      $ctx.Response.StatusCode = 204
      continue
    }
    if ($path -eq '' -or $path.EndsWith('/')) { $path += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $Root $path))
    if ($file.StartsWith($Root) -and [IO.File]::Exists($file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file)]
      if ($type) { $ctx.Response.ContentType = $type }
      $ctx.Response.AddHeader('Cache-Control', 'no-cache')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
  } catch { } finally { $ctx.Response.Close() }
}
