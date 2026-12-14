> **Estado (13/12/2026): CÓDIGO ESCRITO Y PROBADO EN LOCAL (343 pruebas nuevas). Falta subirlo y probarlo en pueba02.**

# Bitácora — Parche chico del buscador de Mensajes

**Continúa:** `BITACORA-MARCAR-LEIDO-Y-BUSCADOR-MENSAJES.md` (sección 10, paso 3) y `BITACORA-MENSAJES-EDITAR-BORRAR-IDIOMAS.md`.

## Qué se hizo
1. **Botón a Buscar Personas siempre disponible.** Con 2+ letras: si no hay personas nuevas y hay chats, sale solo el botón «Buscar «x» en Buscar Personas»; si no hay ni chats, el mensaje + botón (como antes). Si no hay chats pero sí personas, se agrega «No tienes chats con «x». Estas personas sí están en la página.»
2. **Idiomas (17).** Nuevo `js/i18n-mensajes-buscador.js` con: placeholder, Todos, No leídos, «Sin mensajes aún», «Tú:», «No hay chats con ese filtro», «Otras personas», «Ver más en Buscar Personas», los tres mensajes con «{x}», «ahora», «ayer» y la letra de días. Quechua y aimara en español. Revisión nativa pendiente: ar, hi, bg, tr, ko, ja, zh, ru.
3. **Globito rojo en 0.** El globito del menú Mensajes (`mensajesBadge`) ahora se esconde cuando no hay mensajes sin leer (antes mostraba «0»). Empieza oculto en `index.html`.
4. **Fecha.** `tiempoCorto` usa el diccionario para «ahora/ayer/d» y, para chats de más de 7 días, la fecha corta del idioma (en español y quechua/aimara sigue siendo día/mes). *Interpretación mía de «la fecha»; ver «Por aclarar».*
5. Atributos del cuadro para Brave: ya estaban hechos el 03/12 (`type="search"`, `name`, `autocorrect="off"`); no se tocó.

## Archivos
`js/i18n-mensajes-buscador.js` (nuevo), `js/modules/panel-usuario-3.js`, `index.html`, `pruebas/mensajes-buscador-idiomas.test.js` (nuevo); se actualizaron las pruebas `mensajes-otras-personas` y `mensajes-estilo-messenger` porque los textos ahora salen del diccionario.

## Probar en la página
- [ ] Escribir «Mario» sin chats con él: sale «No tienes chats con…», las personas y «Ver más».
- [ ] Escribir algo que coincide con un chat y con nadie más: aparece el botón «Buscar … en Buscar Personas» y lleva a esa pantalla con el texto puesto.
- [ ] Con 0 mensajes sin leer, el menú Mensajes no muestra globito; con 1 o más, sí, y baja a ocultarse al leer.
- [ ] Cambiar la página a inglés, ruso y árabe: lista, pestañas, buscador y «ayer/yesterday» traducidos.

## Por aclarar
- «La fecha» de la lista del 8/12 era ambigua. Si te referías a otra cosa (por ejemplo la hora dentro de las burbujas, o un chat sin fecha), dime cuál y lo ajusto.

## Sigue pendiente (no entró)
- Enter en el cuadro para buscar personas sin esperar (sección 8.2).
- Borrar conversación; cajas propias en reportar/bloquear; buscador unificado con el Asistente.
- Seguridad de UPDATE y regla de privacidad en Supabase.

## Cómo volver atrás
Subir de nuevo las versiones anteriores de `panel-usuario-3.js` e `index.html` y borrar `js/i18n-mensajes-buscador.js`. No hay cambios en la base de datos.
