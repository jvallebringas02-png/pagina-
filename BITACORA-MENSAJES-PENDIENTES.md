> **Estado: la prueba con dos cuentas se aplaza hasta terminar el panel de admin (decisión del 05/12/2026).** Lista de lo que falta. El código del semáforo y la cabecera ya está subido; falta comprobarlo y cerrar la parte de base de datos.**

# Bitácora — Mensajes: lo que hay que hacer

**Fecha:** 04/12/2026
**Viene de:** `BITACORA-MENSAJES-VENTANA-Y-PAGINA.md` (semáforo, estado único, cabecera de la ventana).
**Contexto:** se está terminando el panel de usuario. Después vienen el panel de admin y una prueba con unas 10 personas.

---

## 0. Qué ya está hecho (para no repetirlo)

- [x] Estado único del buscador, pestaña y conversación abierta (`_estadoMensajes`).
- [x] Semáforo: `activarVista('ventana' | 'pagina' | 'ninguna')`.
- [x] Ampliar (⤢) conserva el texto. Confirmado en capturas.
- [x] La ventana se apaga en la página Mensajes. Confirmado en capturas.
- [x] Botón verde en la página Mensajes: vuelve al muro y abre la ventana (código subido; falta comprobar, ver 1.1).
- [x] Cabecera compacta del chat en la ventana con menú "⋯" (código subido; falta comprobar, ver 1.2).
- [x] Política de INSERT de `mensajes` endurecida en Supabase (sección 2.1).

---

## 1. Comprobar en el navegador (una cuenta)

Se hace en pueba02.vercel.app, recargando con **Ctrl + Shift + R** después de que Vercel diga **Ready**.

### 1.1 Semáforo
- [ ] Escribir "juan" en la página Mensajes, tocar el botón verde: vuelve al muro y la ventana abre con "juan".
- [ ] Con un chat abierto en la página, botón verde: la ventana abre **dentro del mismo chat**.
- [ ] Ir al muro por el menú ("Inicio") desde Mensajes: la ventana queda minimizada y **no se abre sola**.
- [ ] Escribir "juan" en la ventana, ir a "Buscar Personas" y volver a abrir la ventana: sigue "juan".
- [ ] Cambiar a "No leídos" en un lado: el otro abre con esa pestaña.

### 1.2 Cabecera de la ventana
- [ ] Dentro de un chat: nombre en **una línea**, flecha "←" visible, botón "⋯".
- [ ] "⋯" → Buscar en la conversación: funciona.
- [ ] "⋯" → Activar/Desactivar traducción: funciona y el texto del menú cambia.
- [ ] "⋯" → Reportar usuario: abre el formulario de reporte.
- [ ] "⋯" → Bloquear usuario: bloquea.
- [ ] El menú se cierra al elegir una opción y al tocar fuera.
- [ ] "←" vuelve a la lista con el buscador y la pestaña como estaban.
- [ ] En la página grande la cabecera del chat sigue con los iconos sueltos.

### 1.3 Casos de borde
- [ ] Cuenta sin conversaciones: lista vacía sin errores.
- [ ] Cerrar sesión con un chat abierto: no quedan errores en la consola.
- [ ] Nombre muy largo en la cabecera: se corta con "…" y no rompe la ventana.

---

## 2. Base de datos (Supabase) — lo más delicado

### 2.1 Confirmar el INSERT endurecido
**Aplazado: se hará con la prueba de dos cuentas, después del panel de admin.**
- [x] Ya confirmado el **envío**: el 05/12 daniel envió "hola" a juan y a amerrica y quedó guardado (aparece en cada chat y en la lista). La política nueva no bloquea el envío normal.
- [ ] Falta confirmar la **recepción**, que es lo que no se pudo ver con una sola cuenta.
- [ ] Probar con **dos cuentas**: la A escribe a la B y la B responde. Ambas deben poder enviar.
- [ ] El mensaje debe **llegar en vivo** (Realtime respeta RLS; que se envíe no basta).
- [ ] Si falla algo, revertir con:
  ```sql
  drop policy "Usuarios envían mensajes" on mensajes;
  create policy "Usuarios envían mensajes" on mensajes
    for insert with check (emisor_id = auth.uid());
  ```
  y avisar para revisar la subconsulta a `conversaciones`.

### 2.2 Leer las políticas reales de `mensajes` (antes de crear nada)
- [ ] Ejecutar en el SQL Editor:
  ```sql
  select policyname, cmd, qual, with_check
  from pg_policies where tablename = 'mensajes';
  ```
- [ ] Anotar si ya existe alguna política UPDATE. La exportación anterior era un recorte (14 filas de unas 80).

### 2.3 Prueba rápida del contador rojo
- [ ] Con dos cuentas: la B envía un mensaje, la A lo abre. El contador rojo de A debe volver a **0** en el menú, la campana y el botón verde.
- [ ] Si **no baja**, falta UPDATE y se sigue con 2.4.

### 2.4 UPDATE seguro (solo si 2.3 falla o si no hay política)
Principio: RLS **no limita columnas**. Una política UPDATE simple dejaría al receptor reescribir el texto del otro. Se hace así:

- [ ] **Marcar como leído** con una función, no con UPDATE directo. Borrador (revisar nombres de columnas antes de aplicar):
  ```sql
  create or replace function marcar_leido(p_conversacion uuid)
  returns void language sql security definer set search_path = public as $$
    update mensajes m set leido = true
    where m.conversacion_id = p_conversacion
      and m.leido = false
      and m.emisor_id <> auth.uid()
      and exists (select 1 from conversaciones c
                  where c.id = m.conversacion_id
                    and (c.comprador_id = auth.uid() or c.vendedor_id = auth.uid()));
  $$;
  revoke all on function marcar_leido(uuid) from public;
  grant execute on function marcar_leido(uuid) to authenticated;
  ```
- [ ] **Editar y borrar:** política UPDATE solo para el emisor (`emisor_id = auth.uid()` en `using` y `with check`), más un trigger que impida cambiar `emisor_id`, `conversacion_id` y `created_at`. Preferir borrado suave (columna tipo `eliminado`/`borrado_en`) en vez de `DELETE`, para que el otro lado se entere por el canal en vivo.
- [ ] **Cambiar el código** para usar la función: hoy hay tres sitios que hacen `update({ leido: true })`:
  1. `abrirConversacion` (`panel-usuario-3.js`).
  2. El mensaje en vivo (`auth-modales.js`, canal global).
  3. El aviso al volver a la pestaña (`auth-modales.js`, `visibilitychange`).
  Todos pasan a `supabase.rpc('marcar_leido', { p_conversacion: id })`.
- [ ] Anotar el SQL exacto para revertir cada cambio en la bitácora principal.

---

## 3. Subir y desplegar

- [ ] Subir a GitHub los archivos cambiados: `js/modules/panel-usuario-3.js`, `js/modules/auth-modales.js`, `css/estilos.css`, `pruebas/mensajes-semaforo.test.js` y las bitácoras.
- [ ] Verificar en GitHub que `panel-usuario-3.js` contiene `_estadoMensajes`.
- [ ] Vercel: el último despliegue en **Ready** con el mismo mensaje de commit.
- [ ] Recargar con Ctrl + Shift + R antes de probar.
- [ ] Marcar como hechas las pruebas de la sección 9 de la bitácora principal.

---

## 4. Visual y móvil

- [ ] **Móvil — decisión:** ¿la ventana ocupa toda la pantalla (como hoy) o el botón verde lleva directo a la página Mensajes? Mi recomendación: ir directo a la página.
- [ ] Probar en un celular real o en el modo móvil del navegador: que la ventana no tape botones importantes y que "←" y "⋯" se puedan tocar bien.
- [ ] **Página Mensajes:** la barra de arriba aparece vacía, con solo "Publicar" a la derecha. Revisar si debe tener título o quitarse.
- [ ] Revisar el aspecto de la lista y de las burbujas si se quiere más parecido a Messenger (no entró en este cambio).

---

## 5. Decisiones abiertas

- [ ] Móvil: ventana o ir directo a la página (sección 4).
- [ ] ¿La página muestra la X para borrar el texto? Hoy depende del botón nativo de `input type="search"` (en tus capturas sí aparece al escribir).
- [ ] ¿"Nuevo mensaje" (búsqueda por zona) también en la ventana, o solo en la página? Hoy solo en la página; la ventana llega con ampliar (⤢) y "Ver más en Buscar Personas".
- [ ] Barrita visible abajo al minimizar (tipo Messenger) o solo el botón verde. Hoy: solo el botón verde.

---

## 6. Aparte (no entran en el cambio de Mensajes)

### Buscador
- [ ] "Otras personas" muestra resultados poco relacionados ("zapatos" → "america america"). Entrega 1 del buscador.
- [ ] "JUAAAAAAN pérez" no encuentra a Juan. Reducir letras repetidas a **una** en **ambos lados** (consulta y datos), o se rompen nombres como "Aaron" y "Maria". Ver `pruebas/resultado-simulacion.txt`.
- [ ] "zaparos" no se corrige a "zapatos": no hay corrección de tipeos.
- [ ] "Pedro vende laptops" se manda a la IA en vez de buscar a Pedro.

### Datos
- [ ] Revisar en `usuarios` si "amerrica amerrica" y "america america" son dos usuarios o un error de escritura.
- [ ] `README.md` dice 16 idiomas y el código tiene 17: la corrección está preparada, falta subirla.

### Seguridad y limpieza
- [ ] Limpiar políticas duplicadas (`bloqueados`, `productos`).
- [ ] Regla de bloqueos al crear conversaciones: hoy se revisa en el navegador; conviene reforzarla en la política de `conversaciones`.

---

## 7. Después del panel de usuario

> **Riesgo de aplazar:** mientras no se pruebe con dos cuentas, no se sabe si el mensaje llega en vivo ni si el contador rojo baja al leer. Es seguro avanzar con el panel de admin, pero esta prueba **debe hacerse antes de la prueba con las 10 personas**.

- [ ] **Panel de admin.** La columna `es_admin` no existe todavía. No usar una columna que el usuario pueda editar en su propia fila: bloquear su UPDATE en RLS o usar una tabla `roles` aparte. Validar el rol en Supabase, no solo ocultando botones.
- [ ] **Prueba con unas 10 personas.** Antes: cerrar las secciones 2 (base de datos) y 4 (móvil).

---

## 8. Orden recomendado

1. Subir y desplegar (sección 3).
2. Comprobar en una cuenta (sección 1).
3. Panel de admin (sección 7).
4. **Antes de las 10 personas:** leer las políticas reales y probar con dos cuentas (secciones 2.1 a 2.3).
5. Si el contador no baja, UPDATE seguro (2.4).
6. Decidir y arreglar móvil (sección 4).
7. Pendientes aparte (sección 6).
8. Prueba con unas 10 personas.

## 9. Cómo volver atrás

- **Código:** subir de nuevo la versión anterior de los archivos desde el historial de commits de GitHub (o aplicar `cambio-mensajes.diff` al revés con `git apply -R`).
- **Base de datos:** cada cambio debe anotar su SQL de reversa. El de la política de INSERT está en 2.1.
