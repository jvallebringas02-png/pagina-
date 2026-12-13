> **Estado (13/12/2026): CÓDIGO ESCRITO Y PROBADO EN LOCAL (200 pruebas). Falta subirlo y probarlo en pueba02 con dos cuentas.**

# Bitácora — Editar y borrar mensajes en todos los idiomas

**Continúa:** `BITACORA-MARCAR-LEIDO-Y-BUSCADOR-MENSAJES.md` (sección 6) y el punto 5 de su orden de trabajo.

## Qué estaba mal
1. Los textos de editar y borrar estaban fijos en español: "Editar mensaje:", "¿Eliminar este mensaje para ambos?", "(editado)", "Mensaje eliminado" y los dos avisos de error.
2. Se usaban `prompt()` y `confirm()` del navegador ("pueba02.vercel.app dice"): feos y no traducibles.
3. Al editar solo se cambiaba `texto_original`. El `texto_traducido` viejo se quedaba, y quien tenía la traducción activa seguía viendo el mensaje SIN editar.

## Qué se hizo
- **Parte 1.** `js/i18n-mensajes-acciones.js` (nuevo): 9 textos en 17 idiomas. Quechua y aimara usan español (igual que `i18n-guia-busqueda.js`). Revisión nativa pendiente: ar, hi, bg, tr, ko, ja, zh, ru.
- **Parte 2.** `index.html`: carga ese archivo antes de `panel-usuario-3.js`.
- **Parte 3.** `panel-usuario-3.js`: `_cajaMensaje()` (caja propia, texto con `textContent`, Esc y clic fuera cancelan, Enter guarda); `editarMensajeChat` y `borrarMensajeChat` la usan; `_renderBurbuja` traduce "(editado)" y "Mensaje eliminado".
- **Parte 4.** Al editar se vuelve a traducir al `idioma_destino` del mensaje; si falla la traducción se guarda `texto_traducido = null` y la otra persona ve el texto editado en su idioma original.
- **Parte 5.** `css/estilos.css`: bloque `.caja-msg*`.
- **Pruebas:** `pruebas/mensajes-editar-borrar-idiomas.test.js` (200 pruebas).

## Archivos
`js/i18n-mensajes-acciones.js` (nuevo), `js/modules/panel-usuario-3.js`, `index.html`, `css/estilos.css`, `pruebas/mensajes-editar-borrar-idiomas.test.js`.

## Probar en la página (dos cuentas, idiomas distintos)
- [ ] A (español) edita un mensaje; B (inglés, traducción activa) ve el texto NUEVO traducido, sin recargar.
- [ ] Cambiar la página a inglés, ruso y árabe: la caja de editar, la de borrar, "(edited)" y "Message deleted" salen traducidos.
- [ ] Esc y clic fuera cierran sin cambiar nada; en móvil la caja cabe en pantalla.
- [ ] Borrar: F5 y sigue borrado, en las dos cuentas.

## Sigue pendiente (no entró aquí)
- **Seguridad:** comprobar desde la consola de B que NO puede editar ni borrar mensajes de A (política UPDATE solo para el emisor; ver `BITACORA-MENSAJES-PENDIENTES.md` 2.4).
- Los mensajes con imagen no tienen botón de borrar.
- El texto de un mensaje "eliminado" sigue guardado en Supabase (decisión de moderación; conviene decirlo en la política de privacidad).
- Iconos ✏️ y 🗑️ muy pequeños.

## Cómo volver atrás
Subir de nuevo las versiones anteriores de los 4 archivos desde el historial de GitHub y borrar `js/i18n-mensajes-acciones.js`. No hay cambios en la base de datos.
