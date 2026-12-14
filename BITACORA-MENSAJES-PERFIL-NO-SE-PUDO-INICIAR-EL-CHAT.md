> **Estado (13/12/2026): CÓDIGO ESCRITO Y PROBADO EN LOCAL. Falta subirlo y probarlo en pueba02.**

# Bitácora — "No se pudo iniciar el chat." al pulsar "Mensaje" en un perfil

**Síntoma:** en el perfil de otra persona (ej. jose daniel, visto por juan), el botón "Mensaje" mostraba "No se pudo iniciar el chat." y no abría nada.

**Causa probable (no confirmada):** `iniciarChatDesdePerfil` (`panel-usuario-2.js`) tenía su propia copia del código, más débil que `iniciarConversacionDirecta` (`panel-usuario-3.js`):
1. No filtraba `producto_id is null`: con 2 o más chats entre las mismas personas, `maybeSingle()` falla y el código intentaba crear otro.
2. Al crear no mandaba `estado: 'activo'` (la tabla tiene un check de `estado`).
3. No revisaba bloqueos.
4. Su `catch` mostraba un aviso genérico y no escribía nada en la consola: el error real se perdía.

**Arreglo:** `iniciarChatDesdePerfil` ahora llama a `iniciarConversacionDirecta` (la misma de "Otras personas" y "Contactar"). Esa abre el chat en la ventana flotante y, si falla, muestra «Error al iniciar la conversación: <motivo real>».

**Si después de subirlo sigue fallando:** el aviso ahora trae el motivo. Si dice `row-level security` es la política INSERT de `conversaciones`; si dice `violates check constraint`, es un valor de `estado`. Pásame el texto exacto.

**Cambia:** al pulsar "Mensaje" en un perfil, el chat se abre en la ventana flotante (antes iba a la página Mensajes).

**Archivos:** `js/modules/panel-usuario-2.js`, `pruebas/mensajes-perfil-chat.test.js`.
**Volver atrás:** subir la versión anterior de `panel-usuario-2.js`. Sin cambios en la base de datos.
