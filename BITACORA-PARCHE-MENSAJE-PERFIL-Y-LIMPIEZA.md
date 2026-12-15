# Bitácora — Parche: botón "Mensaje" del perfil + prueba vieja + limpieza (15/12/2026)

**Base:** zip `pagina--main_3` (el más reciente que subió el usuario).
**Estado:** código escrito y probado en local (25 de 25 archivos de prueba en `pruebas/` pasan; sintaxis de todos los `.js` sin errores). **Falta subirlo y probarlo en pueba02.**

## 1. Qué se arregló

### 1.1 Botón "Mensaje" dentro de un perfil (`js/modules/panel-usuario-2.js`)
- **Antes:** `iniciarChatDesdePerfil` tenía su propia copia del código, más débil: no filtraba `producto_id is null`, no mandaba `estado: 'activo'`, no revisaba bloqueos y escondía el error real con "No se pudo iniciar el chat.".
- **Ahora:** llama a `iniciarConversacionDirecta` (`panel-usuario-3.js`), la misma de "Otras personas" y "Contactar".
- **Cómo se nota:** al pulsar "Mensaje" en un perfil, el chat se abre en la ventana flotante (antes iba a la página Mensajes). Si falla, el aviso trae el motivo real: «Error al iniciar la conversación: …».
- Era lo que ya decía `BITACORA-MENSAJES-PERFIL-NO-SE-PUDO-INICIAR-EL-CHAT.md`: el arreglo estaba escrito pero **este archivo no estaba subido** (por eso fallaban 3 pruebas).

### 1.2 Prueba vieja (`pruebas/mensajes-semaforo.test.js`)
- Buscaba `if (!document.hidden) supabase.from`. Desde el 08/12 el código usa `supabase.rpc('marcar_leido', …)`. El código estaba bien; la prueba estaba desactualizada. Ahora busca la versión nueva.

## 2. Archivos de este parche (solo 3)
- `js/modules/panel-usuario-2.js`
- `pruebas/mensajes-semaforo.test.js`
- `BITACORA-PARCHE-MENSAJE-PERFIL-Y-LIMPIEZA.md`

## 3. Limpieza en GitHub (la hace el usuario; yo no puedo borrar archivos allí)

**Borrar (su versión buena ya está en `pruebas/` y pasa):**
- `js/modules/interprete-busqueda-personas.test.js`
- `js/modules/mensajes-perfil-chat.test.js`
- `js/modules/mensajes-semaforo.test.js`
- `js/modules/motor-busqueda-personas-ayuda.test.js`
- `js/modules/motor-busqueda-personas-datos.test.js`
- `js/modules/motor-busqueda-personas.test.js`

  (Estas copias se publican en Vercel y, desde esa carpeta, fallan por rutas. Cuatro de ellas son versiones más viejas que las de `pruebas/`.)

**Borrar (son copias):**
- `conteos-zona.test.js` en la raíz (igual al de `pruebas/`)
- `BITACORA-PANEL-IGUAL-QUE-PAGINA-PRINCIPAL (1).md` (idéntico al original)
- `parche.diff`

**NO borrar a ciegas:**
- `BITACORA-PARPADEO-SESION (1).md` es **distinto** de `BITACORA-PARPADEO-SESION.md`. Abrir los dos, quedarse con el más completo.
- `BITACORA-SEGURIDAD (4).md` es la **única** copia (no hay `BITACORA-SEGURIDAD.md`). **No borrarlo: renombrarlo** a `BITACORA-SEGURIDAD.md`.
  *(Corrección: antes se había dicho que se podía borrar.)*

## 4. Para probar en pueba02
1. Entrar al perfil de otra persona y pulsar "Mensaje": debe abrirse el chat en la ventana flotante.
2. Repetirlo con alguien con quien ya hay chat: debe abrir el chat que ya existe, no crear otro.
3. Con alguien que bloqueaste: debe decir "Tienes bloqueada a esta persona…".
4. Si falla: copiar el texto exacto del aviso. `row-level security` = política INSERT de `conversaciones`; `violates check constraint` = valor de `estado`.

## 5. Volver atrás
Subir la versión anterior de `panel-usuario-2.js`. Sin cambios en la base de datos.

## 6. Sigue pendiente (no entra aquí)
- Privacidad de "Otras personas": revisar `solo_seguidos` y "te bloqueó a ti" con una regla en Supabase (hace falta el resultado de `pg_policies`).
- Prueba del chat con dos cuentas (aplazada hasta terminar el panel de admin).
- Decidir si el repositorio (hoy **público**) pasa a privado, o sacar las bitácoras que describen fallas de seguridad.
