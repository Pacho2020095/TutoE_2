# Compila el GolazoStore.exe de V2 incrustando:
#   - la página web de "tienda camisetas V1" (diseño original: index.html, css, js)
#   - los archivos propios de V2 en "web\" (chat, QR y panel del operador, estilo V1)
# Uso:  powershell -ExecutionPolicy Bypass -File ".\lanzador\compilar.ps1"
#       -Salida "C:\ruta\otro.exe"   → escribe el .exe en otra ruta (útil si está abierto)
# Vuelve a ejecutarlo cada vez que cambies V1 o los archivos de V2\web.
# (El .exe con el diseño "Grada / fanzine" se compila desde "tienda camisetas V3\lanzador".)

param(
  [string]$Salida,
  [string]$Pagina = 'tienda camisetas V1'
)

$ErrorActionPreference = 'Stop'
$fw = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
if (-not (Test-Path (Join-Path $fw 'csc.exe'))) { $fw = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319' }
$csc = Join-Path $fw 'csc.exe'
if (-not (Test-Path $csc)) { throw 'No se encontró csc.exe (.NET Framework 4).' }

$here = $PSScriptRoot                                              # ...\tienda camisetas V2\lanzador
$v2   = Split-Path -Parent $here                                   # ...\tienda camisetas V2
$site = Join-Path (Split-Path -Parent $v2) $Pagina                 # página web base (V3 por defecto)
$web  = Join-Path $v2 'web'                                        # añadidos de V2
$out  = if ($Salida) { $Salida } else { Join-Path $v2 'GolazoStore.exe' }
$icon = Join-Path $here 'golazo.ico'

foreach ($f in 'index.html', 'css\styles.css', 'js\app.js') {
  if (-not (Test-Path (Join-Path $site $f))) { throw "Falta $f en: $site" }
}
foreach ($f in 'operador.html', 'v2\chat.js', 'v2\chat.css', 'v2\qr.js') {
  if (-not (Test-Path (Join-Path $web $f))) { throw "Falta $f en: $web" }
}

# Cada archivo se incrusta como recurso "site/<ruta relativa>"
$resources = @()
foreach ($dir in @($site, $web)) {
  Get-ChildItem -LiteralPath $dir -Recurse -File | Where-Object { $_.Extension -ne '.md' } | ForEach-Object {
    $rel = $_.FullName.Substring($dir.Length + 1).Replace('\', '/')
    $resources += "/resource:$($_.FullName),site/$rel"
  }
}

$cscArgs = @('/nologo', '/target:exe', '/optimize+', '/codepage:65001', "/out:$out",
             "/r:$(Join-Path $fw 'System.Web.Extensions.dll')") + $resources
if (Test-Path $icon) { $cscArgs += "/win32icon:$icon" }
$cscArgs += (Join-Path $here 'Program.cs')

& $csc @cscArgs
if ($LASTEXITCODE -ne 0) { throw "La compilación falló (código $LASTEXITCODE)." }
Write-Host "Listo: $out  ($($resources.Count) archivos incluidos)"
