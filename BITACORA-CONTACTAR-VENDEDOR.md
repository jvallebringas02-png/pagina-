# Bitácora — Botón «Contactar» con los medios del vendedor (28/12/2026)

**Estado:** código y pruebas listos (`node pruebas/contactar-vendedor.test.js`, 38 comprobaciones, con navegador y base falsos). El SQL ya está corrido en Supabase (comprobado: `anon = false`, `authenticated = true`). **Falta probar en la página real.**

## Qué hace
Al pulsar **Contactar** en un anuncio con vendedor real, se abre una ventana con los medios que el vendedor registró en su perfil (WhatsApp, teléfono, correo, Telegram, Facebook, Instagram, TikTok). Cada medio tiene **Abrir** (en pestaña nueva) y **Copiar**. Abajo siempre está **Escribir por el chat de remarket-db**. Si el vendedor no registró medios, o si falla la carga, solo queda el chat con un aviso.
- El mensaje de WhatsApp sale escrito: nombra el anuncio y trae su enlace (`/api/anuncio?id=…`).
- Aviso fijo: al salir de remarket-db no podemos ayudar, y no hacer pagos por adelantado.
- Sin sesión: se pide iniciar sesión (y se recuerda la acción). Un anuncio propio solo avisa «Esta es tu propia publicación».
- Los anuncios de ejemplo (sin vendedor) siguen invitando a publicar, como antes.

## Seguridad
- La tabla `contactos` NO se abrió: sigue con su única regla «mi contacto» (cada persona solo ve su fila).
- Lectura de otros: función `medios_de_contacto(p_usuario)` (`sql/contactos-lectura-vendedor.sql`), solo `authenticated`, una persona por vez. Así nadie puede bajarse todos los teléfonos con un `select *`.
- La página revalida cada medio con las mismas reglas del guardado antes de armar un enlace: lo que no cumple no se muestra (por ejemplo `javascript:…`). Máximo 5 medios y uno por tipo. Todo se pinta como texto, nunca como HTML.
- Los enlaces externos llevan `noopener noreferrer`.

## Archivos
`js/modules/contactos.js` (`abrirContactar`, `cerrarContactar` y ayudantes), `js/modules/ui-controller.js` (`contactarProducto` con 3 datos; `data-producto` en el botón de las dos tarjetas; el clic lo pasa), `css/contactos.css` (estilos de la ventana), `sql/contactos-lectura-vendedor.sql`, `pruebas/contactar-vendedor.test.js`, `pruebas/mensajes-otras-personas.test.js` (la prueba buscaba `this.tiempoCorto` y el código usa `self.tiempoCorto`; se corrigió la prueba).

## Límites y pendientes
- Cualquier persona con sesión puede ver los medios de cualquier vendedor (decisión tomada: la interconexión es el norte). Un número registrado no prueba que sea de esa persona.
- Aún no hay botón para **reportar un medio de contacto** sospechoso.
- Los textos de la ventana están solo en español (la página tiene otros idiomas).
- Esta ventana muestra los medios del perfil; todavía no se elige «qué medios mostrar en cada anuncio» (se aplican a todos sus anuncios, como ya estaba).
- Limpieza pendiente en GitHub: borrar `js/contactos.js` y `css/contactos.js` (copias viejas; `index.html` solo carga `js/modules/contactos.js`) y los `panel-usuario-2.js` y `panel-usuario-3.js` sueltos en la raíz.
