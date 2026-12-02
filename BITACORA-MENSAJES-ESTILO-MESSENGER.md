# Bitácora — Mensajes estilo Messenger (2 dic 2026)

## Qué se hizo
La lista de chats (ventanita del botón verde 💬 y pantalla "Mensajes") ahora se parece a la de Facebook:
1. Buscador "Buscar en mensajes" (por nombre de la persona o del producto, sin importar tildes ni mayúsculas).
2. Pestañas **Todos** / **No leídos (n)**.
3. Cada chat muestra: foto, nombre, hora corta (`ahora`, `5 min`, `3 h`, `ayer`, `3 d`, `12/11`), producto (o "Mensaje directo") y último mensaje, con "Tú:" si lo escribiste tú.
4. Chat sin leer: nombre y mensaje en negrita + punto azul (se mantiene el número rojo).
5. Enlace "Ver todo en Mensajes" al pie de la ventanita (se oculta cuando hay un chat abierto).

## Archivos tocados
- `js/modules/panel-usuario-3.js` — `cargarConversaciones` + funciones nuevas `_herramientasConversaciones`, `elegirPestanaConversaciones`, `filtrarConversaciones`, `normalizarBusquedaChat`, `tiempoCorto`.
- `index.html` — pie "Ver todo en Mensajes" en `#floatingChatWindow`.
- `css/estilos.css` — estilos nuevos al final del archivo.
- `pruebas/mensajes-estilo-messenger.test.js` — 16 pruebas.

## Lo que NO cambió
Base de datos, SQL, abrir/escribir/traducir mensajes, moderación. Solo cambia cómo se ve y filtra la lista.

## Ajuste posterior
El buscador es de tipo texto (no "search") y lleva `autocomplete="off"` más marcas para Proton Pass, Bitwarden, 1Password y LastPass, para que esas extensiones no le pongan ofertas de alias encima. Es de la extensión, no de la página.

## Límites
- Los textos nuevos ("Buscar en mensajes", "Todos", "No leídos", "Ver todo en Mensajes", "ayer") están en español; el resto del chat también estaba fijo en español. Traducirlos queda pendiente.
- Las respuestas rápidas, etiqueta Compra/Venta y aviso de seguridad dentro del chat NO se hicieron (se proponen para una segunda parte).
- Probado con datos de ejemplo en Chromium; falta probar en pueba02 con chats reales.

## IMPORTANTE al subir
Reemplazar los **3 archivos** (`panel-usuario-3.js`, `index.html`, `css/estilos.css`). Si falta el css, la lista se ve sin estilo.

## Cómo probar en pueba02
1. Abrir el botón verde 💬: debe verse buscador, pestañas y "Ver todo en Mensajes".
2. Escribir un nombre en el buscador: la lista se filtra.
3. Pestaña "No leídos": solo los chats con punto azul.
4. Entrar a un chat: desaparece "Ver todo"; con ← vuelve.
5. "Ver todo en Mensajes": abre la pantalla grande, con el mismo buscador.
