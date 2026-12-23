# Bitácora — Fotos del chat, comentarios y Supabase (21/12/2026)

**Estado:** código y pruebas listos (`node pruebas/fotos-comentarios.test.js`, 49 pruebas; y la simulación con navegador y base falsos `node pruebas/fotos-comentarios-simulacion.test.js`, 84 comprobaciones). **Los SQL de comentarios y del bucket se corrieron el 21/12 en Supabase sin errores y la prueba de palabras dio 10 de 10 OK; falta probar todo con la página real.** Parte del documento «Esto es lo que falta», puntos 1, 2, 3, 4 (solo peso) y 6.

## 1. Qué cambió
**Limpieza (punto 6)**
- Se borraron `panel-usuario-2.js` y `panel-usuario-3.js` de la RAÍZ: eran copias viejas que `index.html` no carga. El código vive solo en `js/modules/`.
- El comentario de `NSFW_UMBRAL` decía 0.75 y el valor era 0.60. Se dejó 0.60 (lo que ya funcionaba) y se corrigió el comentario. Si se quiere 0.75, cambiar el número.

**Chat, fotos (punto 1)** — `enviarFotoChat` en `panel-usuario-3.js`
- Solo JPG, PNG y WebP, comprobado por el CONTENIDO del archivo (`_tipoRealImagen`), no por el nombre. El selector también filtra, pero no se confía en él.
- Tope de 15 MB antes de reducir; luego se redibuja con el lado más largo a 1280 px y se sube como JPEG (`_reducirFotoChat`). Al redibujar se pierde el GPS y los demás metadatos. Los PNG/WebP transparentes quedan con fondo blanco.
- `fotoEsSegura` revisa la foto YA reducida (la que de verdad se sube).
- La extensión de la ruta sale del tipo comprobado (`chat/<id>/<fecha>.jpg`).
- Cada fallo escribe en la consola la etapa (`validar`, `reducir`, `revisar`, `subir`, `guardar`) y el error real; a la persona se le muestra un aviso corto.
- Si el mensaje se rechaza (privacidad, disparador) o falla algo después de subir, se intenta borrar la foto (`_borrarFotoHuerfana`). Si Supabase no deja borrarla, queda un aviso en la consola.
- Se evita el doble envío y se limpia el selector para poder elegir la misma foto otra vez.

**Comentarios (punto 2)** — `panel-usuario-2.js`, `panel-usuario-1.js`
- `enviarComentarioFB` revisa antes de guardar: largo máximo 1000, `moderarMensaje` (el filtro del chat: contacto, pagos fuera de la plataforma, teléfonos) y `contieneContenidoProhibido`. El campo tiene `maxlength=1000`.
- Botón **Reportar** en los comentarios ajenos (los propios siguen con Eliminar). Usa el mismo cuadro de reportes; manda solo `comentario_id`.
- Si el disparador de Supabase rechaza un comentario (error 23514) se muestra el aviso claro.

**Fotos de publicaciones (punto 4, solo peso)**
- Se rechaza una foto de más de 8 MB al elegirla (`FOTO_PUBLICACION_MAX_BYTES`).

## 1b. Fotos de perfil, portada y publicaciones (21/12/2026, segunda entrega)
- Nuevo ayudante `_prepararFotoSegura` (panel-usuario-3.js): tipo REAL por el contenido, peso, reducción (borra el GPS) y filtro de contenido sobre la foto ya reducida. Lo usan perfil, portada y publicaciones.
- **Foto de perfil:** 800 px, máximo 5 MB, bucket `avatars`. **Portada:** 1600 px, máximo 5 MB, bucket `portadas`. Ya pasan por el filtro de contenido (antes no). Solo JPG, PNG o WebP: se quitó el GIF porque un GIF animado se saltaba el filtro (solo mira un fotograma). Si falla guardar el perfil, se borra la foto subida.
- **Publicaciones:** las fotos se reducen a 1600 px (pierden el GPS), se revisan ya reducidas (filtro y QR) y la extensión de la ruta sale del tipo comprobado. El GIF sigue permitido y no se toca (para no perder la animación).
- Los mensajes técnicos del filtro ya no se muestran a la persona; quedan en la consola.
- **Pendiente:** los buckets `avatars` y `portadas` siguen sin límite de peso, tipos ni carpeta propia en Supabase (falta mirar su estado y preparar el SQL).

## 2. SQL (hay que correrlo en Supabase)
Orden recomendado:
1. `sql/fotos-bucket-y-carpetas.sql`: **primero la Parte A** (solo mira: estado del bucket, carpetas y tipos ya subidos, reglas actuales). Después B (10 MB, JPG/PNG/WebP/GIF), C (reglas restrictivas: cada persona solo escribe/cambia/borra en `chat/<su id>/` y `productos/<su id>/`) y D (poder borrar las propias).
2. `sql/comentarios-moderacion.sql`: disparador de largo y palabras en `comentarios`, columnas `comentario_id` y `texto_comentario` en `reportes`, y disparador que pone el autor y copia el texto. Supone `comentarios.id` uuid (hay una consulta al inicio para comprobarlo).
3. `sql/comentarios-moderacion-PRUEBA.sql`: 10 casos, solo lee. Todo debe decir OK.
- Las reglas de la Parte C son RESTRICTIVAS: se suman a las que ya tengas, sin necesidad de conocer sus nombres.
- Cada archivo trae al final su sección «VOLVER ATRÁS».

## 3. Límites y lo que falta
- El filtro de palabras del disparador SQL copia las listas del navegador **a mano**: si se cambia una lista, hay que cambiar la otra. No incluye la revisión de teléfonos del navegador.
- GIF se sigue permitiendo en publicaciones (el bucket lo admite); en el chat no.
- El filtro de imágenes (NSFW.js) sigue detectando solo contenido sexual y corre en el navegador (punto 4, segunda parte, y punto 5 del documento): sin hacer.
- Sin hacer también: enlaces privados con firma, borrar una foto enviada desde la página, límite de envíos por minuto, revisión de imágenes en el servidor.
- Las pruebas `mensajes-reportar.test.js` y `mensajes-privacidad.test.js` leen archivos de `sql/` que no venían en el zip analizado; fallan por eso en esa copia, no por estos cambios.

## 4. Archivos tocados
`js/modules/panel-usuario-1.js`, `js/modules/panel-usuario-2.js`, `js/modules/panel-usuario-3.js`, `sql/fotos-bucket-y-carpetas.sql` (nuevo), `sql/comentarios-moderacion.sql` (nuevo), `sql/comentarios-moderacion-PRUEBA.sql` (nuevo), `pruebas/fotos-comentarios.test.js` (nuevo), `pruebas/fotos-comentarios-simulacion.test.js` (nuevo), este archivo. Borrados: `panel-usuario-2.js` y `panel-usuario-3.js` de la raíz.
