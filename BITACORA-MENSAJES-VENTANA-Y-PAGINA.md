> **Estado: CÓDIGO ESCRITO Y PROBADO EN LOCAL. Falta subirlo y probarlo con dos cuentas.**

# Bitácora — Mensajes: ventana flotante y página "Mensajes" como una sola cosa

**Fecha:** 04/12/2026
**Contexto:** se está terminando el panel de usuario. Después vienen el panel de admin y una prueba con unas 10 personas.

---

## 1. Qué se vio (capturas en pueba02.vercel.app)

1. Ventana y página muestran la misma lista, pero cada una tiene **su propio buscador y pestañas**. Lo que se escribe en una no pasa a la otra.
2. En la página Mensajes la ventana sigue abierta encima (misma lista dos veces).
3. **Ventana → página (ampliar ⤢):** con "juan" escrito, la página abre con el buscador **vacío**.
4. **Página → ventana:** con "juan" en la página, la ventana abre con el buscador **vacío**.
5. Ventana y página abiertas a la vez, cada una con un filtro distinto.
6. Al volver al muro desde Mensajes, el chat queda "pegado" (no se libera la conversación activa).
7. Contraste: **Buscar Personas sí recibe el texto** ("zaparos" pasó bien). Solo Mensajes lo pierde.
8. Nombres "amerrica amerrica" (lista) y "america america" (ventana): revisar en `usuarios`.

## 2. Por qué pasaba

- `cargarConversaciones` dibujaba la lista para dos modos (`panel` y `flotante`), cada uno con sus propios elementos (`convBuscador-…`, `convTab…-…`). **El estado vivía en las cajas, no en un lugar común.**
- `expandirChatFlotante()` solo guardaba el id de la conversación, no el texto ni la pestaña.
- `menuClick` no minimizaba la ventana al entrar a Mensajes ni liberaba el chat al salir.

## 3. Idea central: el semáforo

Ventana y página son **una sola cosa con dos pantallas**. Una se enciende y la otra se apaga. Nunca las dos.

| Estás en… | Qué pasa |
|---|---|
| Muro y abres Mensajes (menú o ⤢) | Aparece la página Mensajes. La ventana se minimiza. |
| Página Mensajes y vas a otra sección | La página se cierra, se libera el chat y la ventana **queda minimizada** (no se abre sola). |
| Muro y tocas el botón verde | Se abre la ventana sobre el muro, sin ocultarlo. |
| Página Mensajes y tocas el botón verde | Se guarda el estado, la página se cierra (vuelve al muro) y la ventana abre con el mismo buscador, pestaña y chat. Es la vuelta del semáforo. |

Una sola función controla todo: `PanelUsuario.activarVista('ventana' | 'pagina' | 'ninguna')`.

## 4. Espejo en ambos sentidos

Un solo estado: `PanelUsuario._estadoMensajes = { texto, pestana, convId }`.

| Qué | Resultado |
|---|---|
| Texto del buscador | Igual en las dos pantallas |
| Pestaña Todos / No leídos | Igual |
| Conversación abierta | La misma se reabre dentro del chat en la otra pantalla (opción b) |
| "Otras personas" | Se recalcula con el mismo texto |
| Contador rojo | Una sola función (`actualizarBadgesMensajes`) para menú, campana y botón verde |

- Al minimizar **no se borra** nada. El filtro solo se limpia con la X del cuadro.
- Al pasar de pantalla se **cierra el canal en vivo** de la conversación anterior.
- Si la persona sale del chat con "←" a propósito, la conversación deja de heredarse.
- Un mensaje que llega con la pestaña del navegador oculta se pinta, pero se marca como leído **recién al volver**.

**Buscador igual en ambos.** El chat completo (editar, borrar, "Nuevo mensaje") no se tocó en este cambio; ver sección 9.

## 5. Qué se cambió (4 archivos + 1 prueba)

| Archivo | Cambio |
|---|---|
| `js/modules/panel-usuario-3.js` | `_estadoMensajes`, `activarVista`, `_liberarCanalConversacion`. El buscador y las pestañas se pintan desde el estado; `filtrarConversaciones` y `elegirPestanaConversaciones` lo leen y escriben; al pintar la lista se aplica el filtro guardado y se reabre la conversación guardada. "Nuevo chat con persona" no abre la ventana si se está en la página Mensajes. |
| `js/modules/panel-usuario-1.js` | `menuClick`: guarda la sección actual, apaga la vista al salir de Mensajes, y entra a Mensajes con `activarVista('pagina')`. |
| `js/modules/auth-modales.js` | `toggleChatFlotante` usa el semáforo; desde la página Mensajes vuelve al muro y abre la ventana. `expandirChatFlotante` ya no pasa parámetros (el estado es común). No marca como leído con la pestaña oculta. |
| `css/estilos.css` | Estilos de la cabecera compacta de la ventana y del menú "⋯". |
| `pruebas/mensajes-semaforo.test.js` | Nueva: 25 pruebas del estado, el semáforo y la cabecera. |

No se tocó la lógica de búsqueda ni la base de datos.

**Pruebas en local:** semáforo 25/25, mensajes-estilo-messenger 16/16, mensajes-otras-personas 16/16, conexion-pantallas 37/37.

## 5b. Cabecera del chat en la ventana (estilo Messenger)

Lo que se vio: al entrar a un chat en la ventana, el chat reemplaza la lista y la cabecera quedaba apretada (nombre partido en dos líneas, "Última vez" y "Mensaje directo" amontonados, flecha "←" casi invisible, cuatro iconos ocupando el ancho).

Decisión: **una sola ventana, un solo chat a la vez** (no se copian las ventanitas múltiples de Facebook: confunden y cada una sería un canal en vivo más). Lista y chat se alternan dentro de la misma ventana.

- Cabecera compacta: flecha "←" visible, foto de 36 px, nombre en **una línea** (con "…" si es largo) y debajo "Última vez · Mensaje directo" en letra chica.
- Buscar en la conversación, traducir, reportar y bloquear pasan a un menú **"⋯"** (se cierra al tocar fuera o al elegir una opción).
- El buscador y las pestañas se quedan en la lista; al volver con "←" siguen con lo escrito (estado compartido).
- **La página grande no cambia**: conserva los iconos sueltos.
- Para cambiar de conversación: "←" → lista → elegir otra. Al cambiar se cierra el canal en vivo de la anterior.

## 6. Seguridad en `mensajes` (aplicado hoy en Supabase)

- **Hallazgo:** la política de INSERT solo comprobaba `emisor_id = auth.uid()`. Cualquiera con sesión que conociera un `conversacion_id` podía escribir en conversaciones ajenas.
- **Aplicado el 04/12/2026:** "Usuarios envían mensajes" ahora exige además que la conversación pertenezca al usuario (comprador o vendedor).
- **Para revertir:** `drop policy "Usuarios envían mensajes" on mensajes; create policy "Usuarios envían mensajes" on mensajes for insert with check (emisor_id = auth.uid());`
- **Por confirmar:** probar el chat con dos cuentas (enviar y recibir). Recordar que Realtime respeta RLS: probar que el mensaje **llega en vivo**, no solo que se envía.

## 7. Pendiente que condiciona el espejo: UPDATE en `mensajes`

- El código hace tres `UPDATE`: marcar leído (`abrirConversacion`), editar y borrar.
- La exportación de políticas era un recorte; **primero leer las reales:** `select * from pg_policies where tablename = 'mensajes';`
- Si no hay UPDATE, esas acciones fallan en silencio (el contador rojo no baja).
- **Cuidado:** RLS no limita columnas. Una política UPDATE simple dejaría al receptor reescribir el texto del otro. Opciones: `grant update (leido)` por columna, un trigger, o funciones `security definer` (`marcar_leido(conv_id)`, `editar_mensaje(id, texto)`).
- Para borrar, preferible borrado suave (`borrado_en`) para que el otro lado se entere por el canal en vivo.

## 8. Orden de trabajo

1. [ ] Leer las políticas reales de `mensajes` (SQL de la sección 7).
2. [ ] Probar el chat con dos cuentas (enviar y recibir en vivo).
3. [ ] Probar si el contador rojo baja al leer. Si no, aplicar UPDATE seguro.
4. [x] Cambio de los tres archivos (sección 5).
5. [ ] Subir a GitHub, esperar el despliegue en Vercel.
6. [ ] Probar los dos sentidos con dos cuentas (sección 9).

## 9. Pruebas que debe pasar (en el navegador)

- [x] Escribir "juan" en la ventana y ampliar (⤢): la página abre con "juan" (confirmado en captura el 04/12).
- [ ] Escribir "juan" en la página, ir al muro y abrir la ventana: sigue "juan".
- [ ] Cambiar a "No leídos" en un lado: el otro abre igual.
- [ ] Abrir un chat en la ventana y ampliar: la página abre dentro del mismo chat.
- [ ] Abrir un chat en la página, ir al muro y tocar el botón verde: la ventana abre dentro del mismo chat.
- [x] En la página Mensajes la ventana no se ve (confirmado en captura el 04/12).
- [ ] En la página Mensajes con "juan", tocar el botón verde: vuelve al muro y la ventana abre con "juan".
- [ ] Ir al muro desde Mensajes: la ventana queda minimizada y no se abre sola.
- [ ] Mensaje desde la cuenta B: aparece en la cuenta A sin recargar.
- [ ] Leer en un lado: el contador rojo baja en los tres sitios.
- [ ] Ir al muro con un chat abierto y volver: sin mensajes duplicados ni marcados como leídos sin verlos.
- [ ] Cuenta bloqueada por la otra: enviar y recibir.
- [ ] Cuenta sin conversaciones: lista vacía sin errores.
- [ ] Cerrar sesión con un chat abierto: el canal se libera.
- [ ] En la ventana, dentro de un chat: nombre en una línea, "←" visible, botón "⋯" con 4 opciones.
- [ ] "⋯" → Buscar en la conversación / Traducir / Reportar / Bloquear: cada opción funciona y el menú se cierra.
- [ ] Dentro del chat, "←" vuelve a la lista con el buscador y la pestaña como estaban.
- [ ] Elegir otra persona desde la lista: el chat anterior ya no recibe mensajes en vivo.
- [ ] En la página grande la cabecera del chat sigue igual que antes.
- [ ] En móvil la ventana no tapa botones importantes.

## 10. Cómo volver atrás

- **Código:** subir de nuevo la versión anterior de los archivos desde el historial de commits de GitHub (o aplicar `cambio-mensajes.diff` al revés con `git apply -R`).
- **Base de datos:** el único cambio de hoy es la política de INSERT; el SQL para revertir está en la sección 6.

## 11. Decisiones

**Tomadas**
- Semáforo con una sola función (`activarVista`).
- Buscador y pestañas iguales en las dos pantallas, con un solo estado.
- Conversación abierta heredada **en ambos sentidos**, entrando directo al chat (opción b). Cambia la recomendación inicial (lista con chat marcado).
- Minimizar = botón verde solamente.
- Una sola ventana con cabecera estilo Messenger; opciones en "⋯" solo en la ventana.
- Botón verde en la página Mensajes = vuelta del semáforo (guarda, vuelve al muro, abre la ventana).

**Abiertas**
- [ ] "Nuevo mensaje" (búsqueda por zona) queda solo en la página; la ventana llega a lo completo con ampliar (⤢) y "Ver más en Buscar Personas". Editar y borrar ya existen en la ventana y no se tocaron.
- [ ] Móvil: ¿ventana o botón verde directo a la página Mensajes?
- [ ] ¿La página muestra la X para borrar el texto? Hoy depende del botón nativo del navegador en `input type="search"`.

## 12. Observaciones aparte (no entran en este cambio)

- Buscador de "Otras personas" poco relacionado ("zapatos" → "america america"). Entrega 1 del buscador.
- "JUAAAAAAN pérez" no encuentra a Juan: reducir letras repetidas a una **en ambos lados** (consulta y datos), o se rompen "Aaron" y "Maria".
- "zaparos" no se corrige a "zapatos": sin corrección de tipeos.
- "Pedro vende laptops" se manda a la IA en vez de buscar a Pedro.
- Nombre "amerrica" vs "america": revisar en `usuarios`.
- `README.md` dice 16 idiomas y el código tiene 17.
- Limpieza de políticas duplicadas (`bloqueados`, `productos`) y regla de bloqueos al crear conversaciones.
- Panel de admin: no usar una columna `es_admin` editable por el usuario. Bloquear su UPDATE en RLS o usar tabla `roles` aparte; validar el rol en Supabase, no ocultando botones.
