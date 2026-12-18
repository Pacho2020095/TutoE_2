# Compila el GolazoStore.exe de V4 ("Golazo × GitHub", sobre el diseño de V3) incrustando:
#   - la página de V4: index.html, css\, js\, fonts\
#   - el chat, el QR y el panel del operador adaptados a V3/V4: web\
# Uso (desde la carpeta de V4, con el .exe cerrado):
#   powershell -ExecutionPolicy Bypass -File ".\lanzador\compilar.ps1"
#   -Salida "C:\ruta\otro.exe"   → escribe el .exe en otra ruta (útil si está abierto)

param([string]$Salida)

$ErrorActionPreference = 'Stop'
$fw = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
if (-not (Test-Path (Join-Path $fw 'csc.exe'))) { $fw = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319' }
$csc = Join-Path $fw 'csc.exe'
if (-not (Test-Path $csc)) { throw 'No se encontró csc.exe (.NET Framework 4).' }

$here = $PSScriptRoot                     # ...\tienda camisetas V4\lanzador
$v3   = Split-Path -Parent $here          # ...\tienda camisetas V4
$web  = Join-Path $v3 'web'
$out  = if ($Salida) { $Salida } else { Join-Path $v3 'GolazoStore.exe' }
$icon = Join-Path $here 'golazo.ico'

foreach ($f in 'index.html', 'css\styles.css', 'js\app.js', 'fonts\Anton-Regular.ttf') {
  if (-not (Test-Path (Join-Path $v3 $f))) { throw "Falta $f en: $v3" }
}
foreach ($f in 'operador.html', 'v2\chat.js', 'v2\chat.css', 'v2\qr.js') {
  if (-not (Test-Path (Join-Path $web $f))) { throw "Falta $f en: $web" }
}

# Cada archivo se incrusta como recurso "site/<ruta relativa>"
$resources = @()
$pageItems = @(Get-Item -LiteralPath (Join-Path $v3 'index.html'))
foreach ($d in 'css', 'js', 'fonts') { $pageItems += Get-ChildItem -LiteralPath (Join-Path $v3 $d) -Recurse -File }
foreach ($file in $pageItems) {
  $rel = $file.FullName.Substring($v3.Length + 1).Replace('\', '/')
  $resources += "/resource:$($file.FullName),site/$rel"
}
Get-ChildItem -LiteralPath $web -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($web.Length + 1).Replace('\', '/')
  $resources += "/resource:$($_.FullName),site/$rel"
}

$cscArgs = @('/nologo', '/target:exe', '/optimize+', '/codepage:65001', "/out:$out",
             "/r:$(Join-Path $fw 'System.Web.Extensions.dll')") + $resources
if (Test-Path $icon) { $cscArgs += "/win32icon:$icon" }
$cscArgs += (Join-Path $here 'Program.cs')

& $csc @cscArgs
if ($LASTEXITCODE -ne 0) { throw "La compilación falló (código $LASTEXITCODE)." }
Write-Host "Listo: $out  ($($resources.Count) archivos incluidos)"
