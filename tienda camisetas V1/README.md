# Golazo Store V1 — página web

Tienda demo de camisetas de fútbol, 100 % local (HTML + CSS + JavaScript, sin dependencias ni internet).
Los equipos y diseños son ficticios y las camisetas se dibujan con SVG.

> La versión ejecutable (`GolazoStore.exe`, que además permite abrir la tienda desde otros
> dispositivos de la red Wi-Fi) está en la carpeta **`tienda camisetas V2`**.

## Cómo abrirla

- **Opción rápida:** doble clic en `index.html`.
- **Con servidor local:**

  ```powershell
  python -m http.server 8530 --directory "C:\Users\Equipo\Documents\Claude\tienda-camisetas\tienda camisetas V1"
  ```

  y abre <http://localhost:8530>.

## Qué incluye

- Catálogo de 12 camisetas (clubes, selecciones y retro) con búsqueda, filtro por categoría y precio, y orden.
- Ficha de producto con vista frente/espalda, tallas (algunas agotadas), cantidad y personalización
  de nombre y dorsal con vista previa en vivo (+$25.000).
- Carrito lateral guardado en `localStorage`, barra de progreso para envío gratis (desde $250.000)
  y cupón de descuento **GOLAZO10** (10 %).
- Checkout simulado (contraentrega, transferencia o tarjeta simulada) con confirmación de pedido.
  No se cobra nada ni se envían datos.
- Diseño responsive (escritorio y móvil).

## Estructura

```
tienda camisetas V1/
├── index.html
├── css/styles.css
└── js/app.js      ← catálogo (PRODUCTS), carrito, checkout y dibujo SVG
```

Para añadir productos, agrega un objeto al arreglo `PRODUCTS` en `js/app.js`
(`pattern` admite: `stripes`, `hoops`, `sash`, `halves`, `band`, `chevron`, `solid`).

Si cambias la página, regenera el ejecutable de V2 (ver su README) para que incluya los cambios.
