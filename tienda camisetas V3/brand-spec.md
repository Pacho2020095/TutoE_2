# Golazo Store V3 — brand spec (dirección "Grada / fanzine")

> Documento de referencia del rediseño profundo (skill **web-design-engineer**, modo *Redesign · Overhaul*).
> Todas las decisiones visuales de V3 deben poder rastrearse a este archivo.

## Dirección elegida

- **Escuela:** Brutalista / Raw
- **Receta:** `bloomberg-businessweek-turley` — portadas de Bloomberg Businessweek 2014–2019 (Richard Turley → Tracy Ma)
- **Traducción al fútbol:** *fanzine de grada*. La tienda se lee como una revista de hinchas impresa a toda prisa:
  tipografía gigante que rompe la rejilla, camisetas recortadas sobre campos de color saturado, cortes bruscos.
- **Elegida por el usuario** el 30-nov-2026 entre 3 direcciones (Tablero de partido · Grada/fanzine · Vitrina de colección).

## Design Read

```yaml
artifact: tienda e-commerce demo (portada + catálogo + ficha + carrito + checkout + chat de V2)
audience: hinchas en Colombia; mayoría en el teléfono (entran por el QR de V2) y en PC
visual-language: brutalismo editorial de portada de revista → fanzine de grada
mode: redesign-overhaul
visual-variance: 8      # rejilla rota a propósito, tipografía que toca los bordes, ángulos
motion-intensity: 3     # sin easing suave: cortes secos, "golpes" al entrar; nada decorativo
information-density: 5  # igual que V1: 12 camisetas, precio, tallas, personalización
asset-dependence: 4     # las camisetas SVG propias son los "recortes"; no hay fotos
brand-fidelity: 4       # se conserva el nombre GOLAZO y el generador de camisetas; cambia todo lo demás
```

## Activos

| Activo | Estado |
|---|---|
| Logotipo | No existe logo gráfico: la marca es el **wordmark tipográfico "GOLAZO"** en la fuente display |
| Imagen de producto | Camisetas generadas en SVG por `jerseySVG()` (equipos ficticios). Se usan como recortes sobre campos de color |
| Fotografía | No hay. No se simula con CSS |

## Contratos protegidos (no cambiar)

- IDs y clases que usa `chat.js` de V2: `#productBody`, `.pd-info` (con `h2`, `.eyebrow`, `#addToCart`), `#productModal [data-close]`, `.overlay` / `.open`, `.modal`, `.modal-close`, `.icon-btn`, `.btn`, `.btn-ghost`, `.btn-block`
- Claves de `localStorage`: `golazo-cart-v1`, `golazo-chat-id`, `golazo-chat-name`, `golazo-chat-seen`
- Cupón `GOLAZO10`, precios, envío gratis desde $250.000, personalización +$25.000
- Campos del checkout y aviso de demo (sin cobros reales)
- Generador de camisetas `jerseySVG()` y vista previa en vivo de nombre/dorsal
