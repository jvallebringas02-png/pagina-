# Bitácora — Moderación del chat (16/12/2026)

**Estado (actualizado 16/12/2026):** código subido y `sql/moderacion-mensajes.sql` YA CORRIDO en Supabase. Probado con datos reales (5 casos): imagen `javascript:` rechazada, texto prohibido rechazado, mensaje normal con imagen https pasa, editar un mensaje limpio a uno prohibido se rechaza, y marcar leído/borrar siguen funcionando. Conviven con el disparador que ya existía (`trg_proteger_columnas_mensajes`) sin chocar.
**Origen:** el informe «Fallas de Seguridad y Moderación en el Chat» contrastado con el código. Varias cosas que decía el informe ya estaban resueltas o apuntaban a archivos que no tienen código de chat (`event-controller.js`, `ui-controller.js`, `database.js`); el chat vive en `panel-usuario-3.js`.

## 1. Qué se cambió (`js/modules/panel-usuario-3.js`)
- **Editar ya no es una puerta trasera.** `editarMensajeChat` pasa el texto nuevo por la misma revisión que el envío (`_revisarTextoChat`: filtro local y luego IA). Antes se podía enviar un mensaje limpio y editarlo después.
- **Una sola revisión** para enviar y editar (`_revisarTextoChat`).
- **Imagen del chat solo `https`.** Si `imagen_url` no empieza con `https://` no se pinta ni se abre («Imagen no disponible»); además `window.open` lleva `noopener`. Cierra el hueco de una fila insertada a mano con `javascript:`.
- **Filtro de contacto/pago** (`moderarMensaje`): ya no bloquea «disciplina» (por «plin») ni precios con moneda (`S/ 150000`, `150000 soles`); ahora sí detecta teléfonos dictados dígito por dígito, en grupos (`987 654 321`, `987-654-321`) o con palabras («nueve ocho siete…»), y letras sueltas («w h a t s a p p»). Las palabras cortas (`wsp`, `yape`, `plin`) cuentan solo si empiezan una palabra.
- **Lista de contenido prohibido** (`contieneContenidoProhibido`): normaliza tildes, `c0caina`/`dr0gas`, letras separadas y espacios dobles; exige límite de palabra al inicio y «xxx»/«escort» como palabra completa (no bloquea «talla XXXL»). **Ojo:** esta función también la usa la revisión de publicaciones, así que el cambio aplica ahí también.
- **IA:** el texto del usuario va entre `<<<TEXTO>>>` y `<<<FIN>>>` y se le indica que no obedezca instrucciones que vengan dentro (defensa contra «responde riesgo bajo»). No se probó con el modelo real. `evaluarNivelesAlerta` ahora devuelve `fallo: true` si la IA no respondió.
- Se corrigió el comentario obsoleto «solo registra, no bloquea».

## 2. Supabase (`sql/moderacion-mensajes.sql`, corrido y probado el 16/12)
Disparador `validar_mensaje` en `mensajes`: rechaza `imagen_url` que no sea https, textos de más de 2000 caracteres y unos pocos términos inequívocos. Es el único control que no se salta llamando a la API. Trae bloque VOLVER ATRÁS y una prueba para hacer después de correrlo.

## 3. Decisiones y límites
- **La IA sigue fallando en abierto** si no responde (cuota/caída): el mensaje limpio pasa. Cambiarlo bloquearía todo el chat cuando Groq falle. Decisión pendiente.
- **No se agregó filtro de insultos/amenazas/acoso**: una lista de palabras bloquearía mucho de más y se evade fácil. Propuesta: empezar con reportar un mensaje concreto (ya existe «Reportar usuario») y avisos sin bloqueo automático.
- Reglas de privacidad: ya corridas y probadas en la base (ver `BITACORA-PRIVACIDAD-MENSAJES.md`); falta la prueba desde el sitio con dos cuentas.
- Reportar un mensaje concreto: ver `BITACORA-REPORTAR-MENSAJE.md`.
- `pruebas/mensajes-privacidad.test.js` falla en este zip porque `sql/privacidad-mensajes.sql` no está en el repositorio (la bitácora de privacidad dice que no hace falta subirlo). No es consecuencia de estos cambios.

## 4. Archivos tocados
`js/modules/panel-usuario-3.js`, `pruebas/mensajes-moderacion.test.js` (nuevo), `sql/moderacion-mensajes.sql` (nuevo), este archivo (nuevo).

## 5. Avisos de error del envío (16/12, 2.ª entrega)
`_textoErrorEnvioChat` traduce el error de Supabase: bloqueo/privacidad (42501) → «Esta persona no recibe mensajes nuevos de ti.» (no dice quién bloqueó); lo frenado por el disparador (23514) → «Este mensaje contiene algo que no está permitido en remarket-db.»; antes salía el texto técnico («new row violates row-level security…»). También se aplica al enviar una foto.
