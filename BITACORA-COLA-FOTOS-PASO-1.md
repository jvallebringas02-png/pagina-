# Bitácora: cola de fotos, Paso 1 (la base)

**Fecha:** 22/12/2026
**Plan completo:** imagen `plan-fotos-ia.png` (5 pasos). Este es el **Paso 1 de 5**.

## Qué es este paso
Solo prepara el terreno en Supabase. **No cambia nada de lo que ve la gente**: ningún archivo de la página se toca. No hay que subir nada a GitHub salvo, si quieres, la bitácora, la prueba y la carpeta `sql-cola/`.

## Qué crea (todo nuevo; no modifica nada que ya exista)
1. **Tabla `fotos_revision`** (la cola): quién subió la foto, de dónde (`publicacion`, `perfil`, `portada`, `chat`), dónde está guardada, y su estado: `pendiente`, `aprobada`, `dudosa` o `rechazada`. También guarda el motivo, la huella de la foto y quién la revisó.
2. **Tabla `fotos_veredictos`**: recuerda el veredicto de una foto ya revisada (`segura`, `dudosa`, `prohibida`) para no gastar cuota si llega repetida. **Solo el servidor** puede leerla o escribirla (nadie con sesión).
3. **Bucket privado `fotos-pendientes`**: carpeta de Storage donde esperan las fotos antes de aprobarse. Es **privado** (nadie con el enlace la ve), máximo 3 MB, solo JPG.
4. **Función `fotos_es_admin()`**: dice si quien consulta es administrador (usa `usuarios.es_admin`, que ya tienes).
5. **6 reglas de seguridad:**
   - Cola: cada persona solo puede **agregar su propia foto**, siempre como `pendiente`, en su carpeta. Solo ve las suyas. **Solo el administrador** puede cambiar el estado. Nadie puede borrar filas de la cola.
   - Bucket: cada persona sube y ve **solo su carpeta** (`<su id>/...`); el administrador ve y borra todas.

## Cómo se aplica (una sola vez, un solo archivo)
1. Abre `sql-cola/TODO-EN-UNO.sql`, selecciona TODO, copia.
2. En Supabase SQL Editor: consulta nueva, pega, **Run**.
3. Abajo deben salir **9 filas**: 6 `regla`, 1 `bucket` (`publico=false`) y 2 `tabla` (`rls=true`).
4. Mándame la captura.

Si falta la columna `usuarios.es_admin`, el archivo se detiene con el mensaje "Falta la columna usuarios.es_admin. No se cambió nada." y no deja nada a medias.

Se puede correr varias veces sin problema. Para solo mirar: `comprobar.sql`.

## Cómo volver atrás
`sql-cola/volver-atras.sql`. **Cuidado:** borra las dos tablas con lo que tengan. El bucket no se borra por SQL (Supabase no deja); si quieres quitarlo, hazlo desde Storage en el panel.

## Cómo se probó
- `node pruebas/fotos-cola-base.test.js`: 17 comprobaciones del texto del SQL.
- **Postgres real (versión 16) con Supabase simulado:** 26 comprobaciones de permisos, entre ellas:
  - una persona no puede meter una foto a nombre de otra, ni ya "aprobada", ni apuntando a la carpeta ajena, ni a otro bucket;
  - cada persona ve solo lo suyo; el admin ve todo; sin sesión no se ve nada;
  - una persona no puede cambiarse el estado ni borrar de la cola;
  - nadie con sesión toca `fotos_veredictos`;
  - en Storage: no se sube a carpeta ajena, no se ve ni se borra lo ajeno; el admin sí;
  - el archivo corre 2 veces seguidas sin error, da las 9 filas, y `volver-atras.sql` funciona.
  El script es `sql-cola/probar-con-postgres-local.sh` (necesita un Postgres local; no es para correr en Supabase).

## Límites (dicho claro)
- Supabase real puede tener detalles que mi simulación no tiene (otras reglas ya puestas, permisos de tu proyecto). Por eso el paso 3 de arriba (las 9 filas) es la verificación final.
- Este paso **todavía no revisa ninguna foto**. La revisión con IA llega en el Paso 2.
- El panel de administrador para aprobar/rechazar llega en el Paso 5. Mientras tanto, el estado se puede cambiar a mano en Supabase.
- Las reglas de las carpetas `avatars` y `portadas` del parche anterior no se tocan.

## Lo que sigue
Paso 2: función de revisión en Supabase + página de prueba para ver veredictos. Necesita la captura de "Limits" de Groq y que tú la despliegues.
