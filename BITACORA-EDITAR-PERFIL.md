> **Estado: SQL APLICADO EN SUPABASE (05/12/2026). CÓDIGO ESCRITO Y REVISADO EN LOCAL. Falta subirlo y probarlo con cuentas reales.**

# Bitácora — Editar perfil (reemplaza el aviso "Próximamente")

**Fecha:** 05/12/2026
**Contexto:** se está terminando el panel de usuario. Después vienen el panel de admin y la prueba con unas 10 personas.

---

## 1. Qué se vio

- En **Mi Perfil**, el botón **Editar perfil** solo mostraba un aviso del navegador: *"Próximamente: podrás cambiar biografía, ciudad y más"*. `editarPerfil()` era únicamente un `alert(...)`.
- La tarjeta de confianza decía **"⏱️ Responde en menos de 1 hora"** para todos los usuarios: texto fijo, sin medir nada.
- La pestaña "Acerca de" mostraba biografía, sitio web y red social, pero **nadie podía escribirlos**.
- Nombres, apellidos y @usuario no se podían editar desde ningún sitio.

## 2. Lo confirmado en Supabase (05/12/2026)

| Consulta | Resultado |
|---|---|
| @usuario repetidos | 0 filas: no hay duplicados. |
| Columnas de `usuarios` | Ya existen `foto_perfil`, `foto_portada`, `ciudad`, `sitio_web`, `red_social`. **No existía `biografia`.** |
| Vista `perfiles_publicos` | Tenía id, nombres, apellidos, localidad_id, categoria, pais, nombre_usuario, created_at, foto_perfil, foto_portada. Le faltaban `ciudad`, `biografia`, `sitio_web`, `red_social`. Definición: `select ... from usuarios` **sin filtro**; opciones NULL (vista normal). |

**Efecto que tenía la vista incompleta:** en el perfil de otra persona, la ciudad salía siempre "Sin ubicación" y "Acerca de" nunca mostraba su sitio web ni su red social. Queda corregido con el SQL de abajo.

La cuenta "amerrica" (doble r) es la cuenta de prueba creada con nombre "america" y apellido "amerrica". Se corrige con este formulario.

## 3. SQL aplicado

```sql
begin;
alter table usuarios add column if not exists biografia text;
alter table usuarios
  add constraint usuarios_biografia_max300
  check (biografia is null or char_length(biografia) <= 300);

create unique index if not exists usuarios_nombre_usuario_unico
  on usuarios (lower(nombre_usuario))
  where nombre_usuario is not null;

create or replace view public.perfiles_publicos as
select id, nombres, apellidos, localidad_id, categoria, pais,
       nombre_usuario, created_at, foto_perfil, foto_portada,
       ciudad, biografia, sitio_web, red_social
from usuarios;
commit;
```

Resultado: "Success. No rows returned".

**Para volver atrás** (la columna `biografia` y las 4 columnas nuevas de la vista pueden quedarse sin problema):
```sql
drop index if exists usuarios_nombre_usuario_unico;
alter table usuarios drop constraint if exists usuarios_biografia_max300;
```

**Visibilidad:** ciudad, biografía, sitio web y red social son ahora visibles para quien pueda leer la vista, que es lo que muestra un perfil público. La vista no incluye correo ni celular.

## 4. Qué se cambió en el código

| Archivo | Cambio |
|---|---|
| `index.html` | Nuevo modal `modalEditarPerfil` (mismo estilo que Configuración): nombres, apellidos, @usuario, biografía con contador, sitio web, red social. |
| `js/modules/panel-usuario-2.js` | `editarPerfil()` abre el modal y relee los datos frescos de la base. Nuevas: `guardarEditarPerfil()`, `cerrarModalEditarPerfil()`, `actualizarContadorBio()`, `urlSegura()`. Se quitó "Responde en menos de 1 hora". |

**Validaciones del formulario**

| Campo | Regla |
|---|---|
| Nombres, apellidos | Obligatorios, máx. 60. |
| @usuario | Opcional. 3 a 30 caracteres: letras, números, punto y guion bajo. Se guarda en minúsculas y sin la @. Si ya está en uso, la base lo rechaza (índice único) y se muestra un aviso claro. |
| Biografía | Máx. 300 (también lo exige la base con `usuarios_biografia_max300`). |
| Sitio web | Solo `http://` o `https://`. Si escriben `mitienda.com`, se guarda como `https://mitienda.com/`. |
| Red social | Máx. 100, texto simple. |

**Al guardar:** se actualiza la sesión local, el nombre y la inicial del encabezado, se recarga el perfil y sale el aviso "Perfil actualizado".

**Corrección de seguridad incluida:** en "Acerca de", el sitio web se mostraba como enlace sin comprobar su inicio. Ahora solo es enlace si es `http(s)`; si no, se muestra como texto. Se probó `urlSegura` con `javascript:`, `JaVaScRiPt:`, `data:`, `ftp:`, `http://localhost` y una URL con comillas: todos rechazados.

**Seguridad que ya estaba:** el trigger `trg_proteger_usuario` impide cambiar `rol_id`, `estado` e `id_estatus` desde el navegador; la política de `usuarios` solo deja editar la propia fila. Texto libre siempre pasa por `escHtml`.

## 4-bis. Ajuste de posición (05/12/2026)

- En la primera prueba el formulario salió pegado a la derecha, tapado en parte por los botones flotantes. Los demás modales (Configuración, Reportar, Compartir, Publicar) ya van centrados por reglas de `css/estilos.css` (línea ~599).
- Se añadió `#modalEditarPerfil` a esa regla: ahora sale en el centro. `css/estilos.css` pasa a ser el tercer archivo a subir.
- Se añadió bajo el campo @usuario: *"Si lo dejas vacío, se muestra el inicio de tu correo"*, porque el perfil muestra un @ inventado a partir del correo cuando el campo está vacío.

## 5. Orden de trabajo

1. [x] Consultas de columnas, duplicados y vista.
2. [x] SQL aplicado (biografía, índice único, vista).
3. [x] Formulario y guardado escritos; sintaxis revisada (`node --check`).
4. [ ] Subir `index.html`, `css/estilos.css` y `js/modules/panel-usuario-2.js` a GitHub y esperar el despliegue en Vercel.
5. [ ] Probar con cuentas reales (sección 6).

## 6. Pruebas que debe pasar

- [ ] Abrir "Editar perfil": el formulario sale con los datos actuales y ya no aparece el aviso "Próximamente".
- [ ] Cambiar nombres y apellidos: cambian en el encabezado, el perfil y la inicial del avatar.
- [ ] Corregir "amerrica" a "america" en la cuenta de prueba.
- [ ] Poner un @usuario ya usado por otra cuenta: aviso claro y no se guarda.
- [ ] @usuario con espacios o símbolos: se rechaza.
- [ ] Dejar el @usuario vacío y guardar: se permite.
- [ ] Biografía de 300 caracteres: pasa. Con 301: no se puede escribir más.
- [ ] Sitio web `javascript:alert(1)`: se rechaza. `mitienda.com`: se guarda como https.
- [ ] Biografía con `<script>` o etiquetas: se ve como texto, no se ejecuta.
- [ ] Otra cuenta abre mi perfil: ve biografía, sitio web, red social y la **ciudad** (antes salía "Sin ubicación").
- [ ] Intentar cambiar `rol_id` desde la consola del navegador: el trigger lo bloquea.
- [ ] En móvil el formulario cabe y el teclado no tapa el botón Guardar.
- [ ] Tras cambiar el @usuario, el buscador de personas encuentra a la persona por el nuevo @.
- [ ] Cancelar y cerrar con ✕ no guarda nada.

## 7. Cómo volver atrás

- **Código:** subir de nuevo la versión anterior de los dos archivos desde el historial de GitHub.
- **Base de datos:** ver sección 3.

## 8. Decisiones abiertas

- [ ] **Cambio del @usuario:** hoy es libre. Limitarlo (por ejemplo, 1 vez cada 30 días) necesita una columna más; se puede añadir después.
- [ ] **"Responde en menos de 1 hora":** quitado hasta tener un cálculo real con el tiempo medio de respuesta.

## 9. Pendientes que siguen abiertos (no entran en este cambio)

- Subir y probar con dos cuentas el cambio de mensajes (`BITACORA-MENSAJES-VENTANA-Y-PAGINA.md`).
- Comprobar si el contador rojo baja al leer (política de UPDATE en `mensajes`).
- Probar la subida de foto de perfil y portada con una imagen real.
- Panel de admin: la columna `es_admin` no existe y el rol debe validarse en Supabase, no solo ocultando botones.
- Prueba con unas 10 personas.
