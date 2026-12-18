# Golazo V4 — edición "Golazo × GitHub"

V4 marca el momento en que el proyecto pasa a trabajarse **con Git y GitHub**: cada versión se guarda como un
commit y se sube al repositorio desde **GitHub Desktop**. Para que se note al abrir la página, la tienda se viste
como una colaboración imaginaria **"Golazo × GitHub"**.

Parte del diseño "Grada / fanzine" de V3 (mismos colores, fuente Anton y reglas de `brand-spec.md`).
V1, V2 y V3 quedan intactas.

> «Golazo × GitHub» es una colaboración **ficticia** con fines educativos. GitHub no participa ni patrocina
> este sitio. Por eso no se usa el logo oficial de GitHub: el sello lleva un dibujo propio de una rama de Git.

## Qué cambia respecto a V3

| Dónde | Novedad |
|---|---|
| Barra superior | "V4 · Edición Golazo × GitHub" y el aviso de que es una demo educativa |
| Cabecera | Marca **GOLAZO × GitHub** (etiqueta oscura con filete verde) |
| Portada | "Edición n.º 04", etiqueta "Golazo × GitHub" y un **sello giratorio** con una rama de Git |
| Portada | La camiseta grande es la nueva **Commit FC** con el dorsal 04 |
| Franja | "Hecho con Git · subido con GitHub Desktop" |
| Sección nueva | **Historial**: las 4 versiones contadas como un `git log --oneline` (la más nueva arriba, `HEAD → main`) |
| Catálogo | Camiseta **Commit FC — Edición Golazo × GitHub** (patrón nuevo `commits`, una cuadrícula verde como el gráfico de contribuciones), categoría **Colab**, tarjeta destacada en oscuro |
| Pie | "× GitHub · edición V4" y la aclaración de que la colaboración es imaginaria |

Colores añadidos solo para la colaboración: fondo `#0D1117`, verde `#2DA44E` y verde claro `#39D353`.
Los contratos protegidos de `brand-spec.md` (ids, clases que usa el chat, claves de `localStorage`, cupón,
precios y `jerseySVG()`) se mantienen.

## Cómo abrirla

- **Con el ejecutable:** doble clic en `GolazoStore.exe`. Igual que en V2 y V3: panel del operador con QR y chat.
- **Solo la página:** doble clic en `index.html`, o con un servidor local:

  ```powershell
  python -m http.server 8562 --directory ".\tienda camisetas V4"
  ```

  En la página sola no aparece el chat (necesita el servidor del `.exe`).

## Sobre el .exe de V4

El `GolazoStore.exe` de esta carpeta se compiló con el compilador de C# de Mono, a partir del mismo `Program.cs`
y los mismos archivos que usa `compilar.ps1`. Se probó sirviendo la página, el chat y el panel del operador, pero
**no en Windows**. Si da cualquier problema, regenéralo en Windows (con el `.exe` cerrado, desde esta carpeta):

```powershell
powershell -ExecutionPolicy Bypass -File ".\lanzador\compilar.ps1"
```

## GitHub Pages: todavía no

V4 se sube al repositorio con GitHub Desktop, pero **aún no se publica con GitHub Pages**. Esa será la siguiente
etapa. (Para Pages solo sirve la parte estática: `index.html`, `css/`, `js/`, `fonts/`. El chat y el QR necesitan
el `.exe`, que es un servidor, y Pages no ejecuta servidores.)

## Estructura

```
tienda camisetas V4/
├── README.md
├── brand-spec.md        ← reglas del diseño (heredadas de V3)
├── GolazoStore.exe      ← ejecutable de V4 (página + chat + QR)
├── index.html           ← portada con sello, sección Historial, catálogo
├── css/styles.css       ← V3 + bloque "Edición Golazo × GitHub"
├── js/app.js            ← V3 + camiseta Commit FC, patrón "commits", categoría Colab
├── fonts/               ← Anton-Regular.ttf + OFL.txt
├── web/                 ← chat, QR y panel del operador (iguales a V3)
└── lanzador/            ← Program.cs (textos de V4), compilar.ps1, golazo.ico
```
