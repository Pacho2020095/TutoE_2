# Golazo Store — tienda demo de camisetas, versión a versión

Proyecto educativo: una tienda web de camisetas de fútbol (equipos ficticios, sin cobros reales) construida
paso a paso. Cada carpeta es una versión completa e independiente.

| Versión | Qué añade | Cómo se abre | ¿En GitHub Pages? |
|---|---|---|---|
| [`tienda camisetas V1`](tienda%20camisetas%20V1/) | La primera tienda: catálogo, nombre y dorsal, carrito y pago simulado. Solo HTML, CSS y JavaScript | `index.html` | Sí |
| [`tienda camisetas V2`](tienda%20camisetas%20V2/) | Un servidor local (`GolazoStore.exe`) con chat cliente ↔ operador y código QR para la red Wi-Fi | `GolazoStore.exe` (Windows) | No: es un servidor |
| [`tienda camisetas V3`](tienda%20camisetas%20V3/) | Rediseño "Grada / fanzine" con su propio `.exe` | `index.html` o `GolazoStore.exe` | Solo la página (sin chat) |
| [`tienda camisetas V4`](tienda%20camisetas%20V4/) | Edición **"Golazo × GitHub"**: el proyecto pasa a versionarse con Git y subirse con GitHub Desktop | `index.html` o `GolazoStore.exe` | Solo la página (sin chat) |
| [`tienda camisetas V5`](tienda%20camisetas%20V5/) | **En vivo con GitHub Pages**: solo archivos estáticos, enlaces a las versiones anteriores y QR para compartir | `index.html` | **Sí: es la página principal** |

`BITACORA.md` es el registro de todo el trabajo, sesión por sesión.

## Cómo se sube este repositorio

1. En GitHub Desktop: **File → Add local repository** (o **Clone** del repositorio vacío) y copiar estas carpetas dentro.
2. Escribir un resumen en **Summary**, por ejemplo `v5: publicada en GitHub Pages`, y pulsar **Commit to main**.
3. Pulsar **Push origin** (o **Publish repository** la primera vez).

## Cómo se publica con GitHub Pages

1. El repositorio debe ser **público** (cuenta gratis).
2. **Settings → Pages → Source: Deploy from a branch**, rama **main**, carpeta **/ (root)** → **Save**.
3. En uno o dos minutos queda en `https://<usuario>.github.io/<repositorio>/`.

El `index.html` de la raíz lleva directo a la V5. El archivo vacío `.nojekyll` hace que GitHub Pages entregue
los archivos tal cual. Cada push a main actualiza la página.

> «Golazo × GitHub» es una colaboración imaginaria con fines educativos; GitHub no participa en este proyecto.
