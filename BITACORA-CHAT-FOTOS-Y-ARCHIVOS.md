> **Estado: PLAN. Todavía no se ha tocado ningún archivo de código para esto.**

# Bitácora — Chat: envío de fotos y archivos

**Fecha:** 14/12/2026
**Base:** zip `pagina--main__2__1.zip` (el más reciente al escribir esto).
**Contexto:** la prueba con dos cuentas (daniel y jose) ya confirmó envío, recepción, marcado como leído y borrado. Al pasar el cursor por la cámara del chat ("Enviar foto") surgió la pregunta de qué implica enviar fotos. Esta bitácora lo ordena antes de tocar código. Falta la prueba con unas 10 personas.

---

## 1. Qué se vio

- El chat (ventana y página) ya tiene un botón de cámara con la ayuda "Enviar foto".
- No es una función nueva por construir: **ya existe y funciona**, pero sin ninguna protección.

## 2. Cómo funciona hoy (lo que dice el código)

Todo está en `js/modules/panel-usuario-3.js`.

| Qué | Dónde (aprox.) | Cómo está |
|---|---|---|
| Selector de archivo | línea ~1154 | `accept="image/*"`: deja elegir cualquier imagen |
| Envío | `enviarFotoChat`, ~1305 | Sube a Storage, bucket `publicaciones`, ruta `chat/<id usuario>/<fecha>.<ext>` |
| Enlace | `getPublicUrl` | Enlace público (solo funciona con un bucket público) |
| Mensaje | tabla `mensajes` | Fila con `imagen_url` y texto "📷 Foto" |
| Dibujo | ~1256 | Miniatura de 200 px, se agranda al tocarla |
| Editar / borrar | ~1267 | Condición `!m.imagen_url`: **las fotos no muestran lápiz ni basurero** |
| Errores | `catch` de `enviarFotoChat` | Solo "No se pudo enviar la foto"; no registra el motivo |
| Filtro de contenido | `fotoEsSegura` (~299) | Existe y se usa en las **publicaciones**; **el chat no lo usa** |

Las publicaciones sí validan tipo (JPG, PNG, GIF, WEBP) y revisan la foto con `fotoEsSegura`, que falla cerrado: si el filtro no carga o da error, no deja pasar la foto.

## 3. Qué implica (riesgos de dejarlo así)

| Tema | Hoy | Riesgo |
|---|---|---|
| Moderación | Sin filtro en el chat | Imágenes explícitas o abusivas entre usuarios |
| Privacidad | Enlace público | Cualquiera con el enlace ve la foto; un DNI o comprobante queda expuesto |
| Datos ocultos | La foto original conserva el EXIF | Puede llevar la ubicación GPS exacta |
| Tamaño | Sin límite ni compresión | Fotos de 3 a 12 MB: lentas y gastan almacenamiento y datos |
| Formato | Cualquier imagen | HEIC no se ve en muchos navegadores; SVG puede llevar código |
| Borrado | No se pueden retirar | Una foto enviada por error no se puede quitar |
| Errores | Aviso genérico sin motivo | No se sabrá por qué falla |
| Storage | Políticas **no revisadas** | Hay que comprobar que cada usuario solo escriba en su carpeta |

## 4. Decisiones tomadas

- [x] El chat acepta **solo JPG, PNG y WebP**. Sin GIF (al reducir se pierde la animación), sin HEIC, sin SVG ni otros.
- [x] La foto se **reduce antes de subirla** (unos 1280 px, como JPG). Eso unifica el formato, baja el peso y borra el EXIF.
- [x] La foto pasa por **`fotoEsSegura`** antes de enviarse; si sale "rechazada" o "error", no se envía.
- [x] Para la prueba con 10 personas el chat queda **solo con imágenes**.

## 5. Decisiones abiertas

- [ ] ¿Algún usuario necesita mandar **PDF** (por ejemplo, comprobantes)? Si no, se deja fuera.
- [ ] Peso máximo de la foto original (propuesta: 15 MB) y de la foto reducida.
- [ ] ¿Vista previa con "Enviar / Cancelar" antes de mandar la foto?
- [ ] ¿Poder borrar una foto enviada? (mostraría "Mensaje eliminado" y quitaría el archivo)
- [ ] Incluir o no en el mismo archivo la corrección del botón ✈️ (queda con la flecha tras enviar; una línea después de `input.value = ''` en `enviarMensajeChat`). Se dejó sin subir; si este cambio va en el mismo archivo, ese detalle entra también.

## 6. Plan A — Solo imágenes (imprescindible)

Todo en `js/modules/panel-usuario-3.js`.

1. [ ] Selector (~1154): `accept="image/jpeg,image/png,image/webp"`.
2. [ ] `enviarFotoChat`, antes de subir:
   - revisar tipo (JPG, PNG, WebP) y avisar si no;
   - revisar peso de la original y avisar si es muy pesada;
   - reducir con una función nueva `_reducirFoto` (canvas, ~1280 px, JPG);
   - pasar por `fotoEsSegura` (si no es `'segura'`, no se envía).
3. [ ] Mensajes de aviso claros para cada caso (formato, peso, contenido no permitido, no se pudo verificar).
4. [ ] `catch` con `console.error` del motivo real, además del aviso.
5. [ ] Avisar al usuario que la primera foto puede tardar unos segundos (el filtro se descarga una vez por sesión).

No cambia la base de datos. Aproximadamente 40 líneas nuevas y una modificada.

### Lo que hace el usuario en Supabase (tú, no el código)
- [ ] Bucket `publicaciones`: poner **peso máximo** y **tipos permitidos** (las reglas de la página se pueden saltar; las del servidor no).
- [ ] Revisar las **políticas de Storage**: cada usuario solo escribe en `chat/<su id>/…`, y nadie puede sobrescribir archivos ajenos.
- [ ] Anotar el SQL o los pasos exactos para revertir cualquier cambio.

## 7. Plan B — Si además se quiere PDF

Solo si la decisión abierta de la sección 5 lo pide. Incluye todo el Plan A más:

1. [ ] Base de datos (borrador, **revisar nombres antes de aplicar**; no se ha visto la tabla):
   ```sql
   alter table mensajes
     add column if not exists archivo_url text,
     add column if not exists archivo_nombre text,
     add column if not exists archivo_tamano integer;
   ```
   Reversa: `alter table mensajes drop column archivo_url, drop column archivo_nombre, drop column archivo_tamano;`
2. [ ] Segundo botón 📎, limitado a `application/pdf`.
3. [ ] Función `enviarArchivoChat`: revisa tipo y peso (propuesta: máx. 5 MB), comprueba que el archivo empiece con `%PDF-`, lo sube y guarda el mensaje.
4. [ ] Dibujo del mensaje: tarjeta con icono, nombre, tamaño y botón de descarga.
5. [ ] Vista previa en la lista de chats ("📎 nombre.pdf").
6. [ ] **Bucket privado aparte** para documentos, con peso máximo, solo PDF y reglas de lectura solo para los dos del chat. Requiere pedir un enlace temporal cada vez que se dibuja un mensaje. Es lo más delicado.

Riesgos del PDF: no hay filtro de contenido ni revisión de virus; suele traer datos personales. Word, Excel, PowerPoint, ZIP y ejecutables **no se permiten**.

## 8. Para después (no entra ahora)

- [ ] Enlaces privados con firma también para las fotos.
- [ ] Revisión de contenido en el servidor (el filtro actual corre en el navegador y puede saltarse).
- [ ] Límite de envíos por minuto.
- [ ] Limpieza de archivos sin uso (por ejemplo, al borrar una conversación).
- [ ] Reportar una foto concreta (hoy solo se reporta al usuario).

## 9. Pruebas que debe pasar

**Con una cuenta**
- [ ] Foto JPG normal: se envía, se ve y se agranda al tocarla.
- [ ] Foto PNG y WebP: se envían.
- [ ] Un PDF, un GIF o un SVG: aviso claro y no se envía.
- [ ] Foto muy pesada: aviso claro y no se envía.
- [ ] Foto inapropiada: aviso y no se envía.
- [ ] La foto enviada pesa mucho menos que la original.
- [ ] Si falla, el motivo aparece en la consola del navegador.

**Con dos cuentas**
- [ ] La foto llega a la otra cuenta sin recargar.
- [ ] El contador rojo sube a quien la recibe y baja al abrir el chat.
- [ ] En la lista de chats aparece "📷 Foto" como último mensaje.
- [ ] La foto enviada no conserva la ubicación (revisar con una herramienta de EXIF).

**Lo que el robot puede y no puede**
- Puede probar los avisos de tipo y de peso.
- No puede probar la subida real ni el filtro de contenido (dependen de Supabase y de una librería descargada de internet).

## 10. Cómo volver atrás

- **Código:** subir de nuevo la versión anterior de `js/modules/panel-usuario-3.js` desde el historial de commits de GitHub.
- **Base de datos:** el Plan A no cambia nada. El Plan B se revierte con el SQL de la sección 7.
- **Supabase (bucket y políticas):** anotar el valor anterior antes de cambiar el peso máximo, los tipos o las políticas.

## 11. Orden de trabajo

1. [ ] Decidir las preguntas abiertas de la sección 5.
2. [ ] Plan A en el código, con pruebas locales y el robot.
3. [ ] Revisar bucket y políticas en Supabase (sección 6).
4. [ ] Subir a GitHub y esperar el despliegue en Vercel.
5. [ ] Probar con dos cuentas (sección 9).
6. [ ] Solo si se decide: Plan B.
7. [ ] Prueba con unas 10 personas.

## 12. Cosas aparte que se vieron (no entran aquí)

- La prueba `mensajes-perfil-chat` falla: el arreglo de `iniciarChatDesdePerfil` que la bitácora del 13/12 da por hecho no está en el código, así que desde un perfil puede salir "No se pudo iniciar el chat.".
- La prueba `mensajes-semaforo` está desactualizada: su versión nueva está en `js/modules/`, carpeta equivocada.
- 24 escrituras a Supabase no revisan su error y 30 `catch` avisan sin registrar el motivo.
- Las dos llamadas muertas `Institucional.procesarRespuestaReclamo` y `procesarRespuestaContacto` (`event-controller.js`, líneas 168-169) conviene borrarlas.
- El contador de comentarios se guarda desde el navegador; con la política actual podría no guardarse cuando comenta otra persona.
