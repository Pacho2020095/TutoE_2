# Golazo V3 — rediseño "Grada / fanzine"

Rediseño profundo de la tienda demo, hecho con la skill **web-design-engineer** (modo *Redesign · Overhaul*).
Dirección elegida: brutalismo editorial al estilo de las portadas de *Bloomberg Businessweek* (era Turley),
traducido a un **fanzine de grada**. Todas las decisiones están en [`brand-spec.md`](brand-spec.md).

V3 es independiente: tiene su propia página **y su propio `.exe`** (con chat y QR, como V2).
V1 (diseño original) y V2 (su `.exe`) quedan intactos.

## Cómo abrirla

- **Con el ejecutable:** doble clic en `GolazoStore.exe`. Abre el panel del operador (QR + chats) y sirve la tienda
  en la red Wi-Fi, igual que el de V2 pero con el diseño nuevo.
- **Solo la página:** doble clic en `index.html`, o con servidor local:

  ```powershell
  python -m http.server 8561 --directory "C:\Users\Equipo\Documents\Claude\tienda-camisetas\tienda camisetas V3"
  ```

  En la página sola no aparece el chat (necesita el servidor del `.exe`).

## Sistema de diseño

| Elemento | Valor |
|---|---|
| Colores | Negro `#000000`, blanco `#FFFFFF`, naranja `#FF3D00`, amarillo `#FFE800`, azul `#001AFF` — máx. 3 por sección |
| Títulos, precios, botones | **Anton** (fuente libre OFL, incluida en `fonts/`), mayúsculas, tamaños enormes |
| Texto | Georgia 16 px; pies de foto en Georgia cursiva 13 px |
| Espaciado | 8 / 16 / 24 / 40 / 64 / 120 px |
| Esquinas / sombras | Radio 0, sin sombras (solo el anillo de foco para teclado) |
| Movimiento | Cortes secos (`steps()`), nada de easing suave; se apaga con "reducir movimiento" |
| Firma visual | Camisetas recortadas con una silueta desplazada ("error de impresión"), sellos torcidos, número de resultados en contorno |

Qué se eliminó respecto a V1: emojis, valoraciones y reseñas inventadas, esquinas redondeadas, sombras suaves y la
paleta verde/lima. El orden "Mejor valorados" pasó a "Equipo: A–Z".

## Regenerar el .exe de V3

Con el `.exe` cerrado, desde esta carpeta:

```powershell
powershell -ExecutionPolicy Bypass -File ".\lanzador\compilar.ps1"
```

## Estructura

```
tienda camisetas V3/
├── brand-spec.md        ← dirección, Design Read, contratos protegidos
├── README.md
├── GolazoStore.exe      ← ejecutable de V3 (página + chat + QR)
├── index.html
├── css/styles.css       ← sistema "Grada / fanzine"
├── js/app.js            ← catálogo, recortes SVG, carrito, checkout
├── fonts/
│   ├── Anton-Regular.ttf
│   └── OFL.txt          ← licencia de la fuente (SIL Open Font License 1.1)
├── web/                 ← chat, QR y panel del operador con el estilo de V3
│   ├── operador.html
│   └── v2/ chat.js · chat.css · qr.js
└── lanzador/
    ├── Program.cs       ← servidor (mismo que V2, textos de V3)
    ├── compilar.ps1
    └── golazo.ico
```
