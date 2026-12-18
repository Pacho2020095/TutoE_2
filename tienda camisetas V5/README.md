# Golazo V5 — la tienda en vivo con GitHub Pages

V5 es la primera versión pensada para estar **en internet**: se publica gratis con **GitHub Pages** desde este
mismo repositorio. Parte de V4 ("Golazo × GitHub") y deja solo lo que GitHub Pages puede servir: archivos
estáticos (HTML, CSS, JavaScript, fuente). V1 a V4 quedan intactas.

## Qué cambia respecto a V4

| Dónde | Novedad |
|---|---|
| Barra superior y portada | "V5 · En vivo en GitHub Pages", punto verde que parpadea y "Edición n.º 05" |
| Sello de la portada | "Golazo × GitHub · En vivo en GitHub Pages" |
| Franja | "En vivo con GitHub Pages · se actualiza con cada push" |
| Historial | v5 es `HEAD → main`. Las versiones con página tienen un enlace **Ver la v4 / v3 / v1** (la v2 no: solo existe como `.exe`) |
| Sección nueva | **Llévala en el bolsillo**: un código QR con la dirección pública de la página y un botón para copiar el enlace |
| Archivos | Sin `GolazoStore.exe`, sin `lanzador/` y sin `web/`: GitHub Pages no ejecuta programas ni servidores |

### El QR de V5 frente al de V2

En V2 el QR lo dibujaba el `.exe` y apuntaba a la IP del computador: solo servía en la misma Wi-Fi.
En V5 el mismo generador (`js/qr.js`) corre en el navegador y codifica la dirección pública
(`https://…github.io/…`), así que funciona desde cualquier lugar. Si la página se abre con doble clic
(`file://`), en lugar del QR aparece un aviso, porque esa dirección solo existe en tu computador.

### Lo que no hay en V5: el chat

El chat cliente ↔ operador necesita un servidor que reciba y guarde los mensajes. GitHub Pages solo entrega
archivos, así que el chat sigue disponible únicamente con el `.exe` de V2, V3 o V4. Para tener chat en
internet haría falta un servicio con servidor (Vercel, Google Cloud, etc.).

## Cómo publicarla con GitHub Pages

En la raíz del repositorio hay un `index.html` que abre esta V5, y un archivo vacío `.nojekyll` (le dice a
GitHub Pages que entregue los archivos tal cual, sin procesarlos).

1. Sube el repositorio con GitHub Desktop (commit + **Push origin**).
2. El repositorio debe ser **público** (con la cuenta gratis de GitHub).
3. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
   Elige la rama **main** y la carpeta **/ (root)**, y pulsa **Save**.
4. Espera uno o dos minutos. La dirección será:
   `https://<tu-usuario>.github.io/<nombre-del-repositorio>/`
   Al abrirla, te lleva a `…/tienda%20camisetas%20V5/index.html` (el `%20` es el espacio del nombre de la carpeta).

Desde ahí, cada **push** a main actualiza la página sola.

## Cómo abrirla en tu computador

Doble clic en `index.html` (sin QR), o con un servidor local para verla como en internet:

```powershell
python -m http.server 8563 --directory ".\tienda camisetas V5"
```

## Estructura

```
tienda camisetas V5/
├── README.md
├── brand-spec.md        ← reglas del diseño (heredadas de V3)
├── index.html           ← portada "en vivo", Historial con enlaces, catálogo, Compartir
├── css/styles.css       ← V4 + bloque "V5 · En vivo"
├── js/app.js            ← V4 + QR de la dirección y botón "Copiar enlace"
├── js/qr.js             ← generador de QR (el mismo de V2), sin dependencias
└── fonts/               ← Anton-Regular.ttf + OFL.txt
```
