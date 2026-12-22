# Bitácora: foto de perfil y portada con filtro

## Qué faltaba
La foto de perfil y la portada se subían SIN filtro: sin revisar el contenido, sin reducir el tamaño, y la foto vieja nunca se borraba. El chat y las publicaciones sí tenían filtro.

## Qué cambia (archivo `js/modules/panel-usuario-2.js`)
1. Se mira el contenido real del archivo (no el nombre). Solo JPG, PNG o WEBP.
2. Máximo 10 MB de origen.
3. Se reduce: perfil 512 px, portada 1600 px (quita el GPS de la foto).
4. Pasa por el filtro NSFW (`fotoEsSegura`). Si rechaza o falla, NO se sube nada.
5. Se sube siempre como `.jpg` a la carpeta propia: `avatars/perfiles/<id>/` o `portadas/portadas/<id>/`.
6. Si se guarda bien, se borra la foto anterior (solo si está en tu carpeta).
7. Si falla al guardar, se borra el archivo nuevo para no dejar basura.
8. No deja subir dos fotos a la vez.

## SQL (carpeta `sql-perfil/`, lo corres tú en Supabase, un archivo a la vez, copiando TODO el archivo)
Orden:
1. **Primero sube el JS nuevo a GitHub** y prueba en pueba02.
2. `parte-A-mirar-sin-cambiar-nada.sql` → solo mira. Mándame lo que salga.
3. `parte-B-limites-del-bucket.sql` → límite 3 MB y solo JPG en `avatars` y `portadas`. (Si lo corres ANTES del JS nuevo, las fotos PNG fallarían.)
4. `parte-C-cada-uno-su-carpeta.sql` → cada usuario solo escribe en su carpeta.
5. `parte-D-poder-borrar-las-propias.sql` → permite borrar tus propias fotos.
6. `comprobar-reglas.sql` → revisa que quedó todo.

Para volver atrás: `volver-atras-parte-B/C/D.sql`.

## Pruebas
`node pruebas/fotos-perfil.test.js` → 41 comprobaciones (archivo disfrazado, más de 10 MB, filtro rechaza/falla, fallo al subir/guardar, borrar solo lo propio, doble subida). Revisión de sintaxis del SQL con pglast; NO se ejecutó en una base real.

## Límites
- El filtro NSFW solo detecta contenido sexual, y corre en el navegador (se puede saltar). Las reglas SQL B y C son la protección real del servidor.
- Armas, drogas, violencia o documentos no se detectan aún → Entrega 2 (asistente con visión).
- Textos nuevos solo en español.
- Si alguien tiene abierta la foto vieja, puede ver una imagen rota hasta recargar.

## Limpieza pendiente en GitHub
`panel-usuario-2.js` y `panel-usuario-3.js` sueltos en la raíz (copias viejas; rompen `fotos-comentarios.test.js`). Borrarlos.
