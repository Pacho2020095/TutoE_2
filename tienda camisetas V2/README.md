# Golazo Store V2 — ejecutable con QR y chat

> El rediseño "Grada / fanzine" tiene **su propio `.exe`** en `..\tienda camisetas V3`. Este de V2 conserva el diseño original (V1).

`GolazoStore.exe` lleva la página web de **V1** incluida por dentro y le añade:

- **Código QR** para abrir la tienda en el teléfono sin escribir la dirección.
- **Chat** entre el cliente (teléfono) y el operador de la tienda (este PC).

## Cómo usarlo

1. Doble clic en `GolazoStore.exe`. Se abre la ventana del servidor y, en el navegador,
   el **Panel del operador** (`http://localhost:8530/operador`).
2. **Escanea el QR** del panel con la cámara del teléfono, que debe estar en la **misma red Wi-Fi**.
   La tienda se abre en el teléfono con el chat ya desplegado.
3. En el teléfono, escribe tu nombre y un mensaje. En el PC aparece la conversación
   (con sonido y contador de mensajes nuevos). Haz clic en ella y responde.
4. Para apagar todo, cierra la ventana del servidor o pulsa Ctrl+C.

### Qué ve cada uno

| | Teléfono / otro equipo (cliente) | Este PC (operador) |
|---|---|---|
| Tienda | Botón flotante **💬 Chat** | Botones **📱 Abrir en el teléfono** (QR) y **💬 Chats** |
| Ficha de producto | Botón **Preguntar por esta camiseta** (abre el chat con la pregunta escrita) | — |
| Panel `/operador` | Bloqueado (403) | QR + lista de conversaciones + respuestas rápidas |

### Notas

- Solo se ejecuta en Windows 10/11. Puedes copiar únicamente el `.exe` a otro PC con Windows y funciona igual.
- La primera vez, Windows puede preguntar por el Firewall: permite el acceso en **Redes privadas**.
  Sin ese permiso, el teléfono no podrá abrir la tienda.
- Al no estar firmado, SmartScreen puede avisar: *Más información* → *Ejecutar de todas formas*.
- Si el puerto 8530 está ocupado, usa el siguiente libre (8531, 8532… hasta 8549). El QR ya lleva el puerto correcto.
- Los mensajes se guardan **en memoria**: se borran al cerrar el `.exe`.
- El teléfono recuerda su conversación (y su nombre) en el navegador mientras el `.exe` siga abierto.
- Para probar el chat sin teléfono: en el mismo PC abre la dirección de red (p. ej. `http://192.168.0.41:8530/?chat=1`);
  el servidor la trata como un cliente.

## Regenerar el .exe

El ejecutable se compila con la página de `..\tienda camisetas V1` más los archivos de `web\`.
Después de cambiar cualquiera de ellos, ejecuta (desde esta carpeta, con el `.exe` cerrado):

```powershell
powershell -ExecutionPolicy Bypass -File ".\lanzador\compilar.ps1"
```

Usa el compilador de C# que ya trae Windows (.NET Framework 4); no hay que instalar nada.
Para compilar en otra ruta (por ejemplo, si el `.exe` está abierto): `-Salida "C:\ruta\otro.exe"`.

## Estructura

```
tienda camisetas V2/
├── GolazoStore.exe      ← ejecutable (página V1 + chat + QR)
├── web/                 ← añadidos de V2 (se incrustan en el .exe)
│   ├── operador.html    ← panel del operador: QR, conversaciones, respuestas
│   └── v2/
│       ├── chat.js      ← chat del cliente y botones del operador (se inyecta en la tienda)
│       ├── chat.css     ← estilos del chat y del QR
│       └── qr.js        ← generador de códigos QR propio (sin internet)
└── lanzador/
    ├── Program.cs       ← servidor web + API del chat (C#)
    ├── compilar.ps1     ← regenera GolazoStore.exe
    └── golazo.ico       ← ícono del ejecutable
```

### API del chat (para referencia)

| Ruta | Quién | Para qué |
|---|---|---|
| `GET /api/info` | todos | ¿es el operador?, enlaces de red para el QR |
| `POST /api/chat/send` | cliente | enviar mensaje `{conv, name, text}` |
| `GET /api/chat/messages?conv=&since=` | cliente | mensajes nuevos + si el operador está en línea |
| `GET /api/op/conversations` | solo este PC | lista de conversaciones y no leídos |
| `GET /api/op/messages?conv=&since=` | solo este PC | mensajes de una conversación (marca como leídos) |
| `POST /api/op/send` | solo este PC | responder `{conv, text}` |
