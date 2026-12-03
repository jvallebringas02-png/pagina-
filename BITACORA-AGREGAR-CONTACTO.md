> **Estado: SOLO DIAGNÓSTICO. NO HAY CÓDIGO NUEVO. Falta decidir la opción (sección 4) antes de programar.**

# Bitácora — "Agregar contacto" no existe

**Fecha:** (completar al guardar)
**Continúa:** `BITACORA-BUSQUEDA-PERSONAS-COMO-DEBERIA-SER.md`
**Base:** zip `pagina--main (1)` descargado por el usuario (el más reciente).
**Alcance:** solo revisar si el usuario puede agregar a otra persona como contacto. No toca el SQL ni la traducción.

## 1. Qué se observó

El usuario indicó que **no existe la opción de agregar contacto**. Se revisó el código del zip más reciente y **es cierto**: no hay ningún botón, función ni tabla de "contactos agregados".

## 2. Qué hay hoy para relacionarse con otra persona (verificado en el código)

| Acción | Dónde aparece | Archivo | Tabla |
|---|---|---|---|
| ➕ Seguir | Menú de la publicación del feed y perfil de la persona | `panel-usuario-1.js` (~línea 165) y `panel-usuario-2.js` (`toggleSeguirDesdePerfil`, ~línea 148) | `seguidores` |
| 💬 Enviar mensaje | Menú de la publicación, resultados de Buscar Personas, vista previa y perfil | `iniciarConversacionDirecta` | `conversaciones`, `mensajes` |
| 🚫 Bloquear usuario | Menú de la publicación | `toggleBloqueado` | `bloqueados` |
| ⭐ Marcar preferido | Menú de la publicación | `toggleFavoritoUsuario` | `usuarios_preferidos` |

## 3. Dónde falta el botón

- **Buscar Personas, resultados** (`panel-usuario-1.js`, ~línea 823): solo hay "Vista previa" y "Mensaje".
- **Buscar Personas, vista previa** (`abrirVistaPreviaPersona`, ~línea 944): solo hay "Ver perfil" y "Mensaje".
- **Seguir no aparece** en ninguna de esas dos pantallas, aunque ya existe en el perfil.

La palabra "contactos" solo se usa en `obtenerContactosRecientes` (`panel-usuario-2.js`, ~línea 425): son las **últimas personas con las que se chateó**, calculadas solas, para sugerir destinatarios en Compartir. El usuario **no las agrega**.

## 4. Opciones (pendiente de decidir)

| | Opción 1: "Agregar contacto" = Seguir | Opción 2: contacto con solicitud y aceptación |
|---|---|---|
| Qué es | El mismo ➕ Seguir que ya existe, con otro nombre, también en Buscar Personas | Una relación de dos lados: se envía solicitud y la otra persona acepta |
| Base de datos | No cambia (usa `seguidores`) | Tabla nueva en Supabase con sus políticas |
| Pantallas | Un botón en resultados y vista previa | Botón, avisos de solicitud, lista de contactos, aceptar/rechazar |
| Riesgo | Bajo. Es unilateral: la otra persona no acepta | Mayor. Más código y más pruebas |
| Traducción | 1 o 2 textos nuevos a los idiomas de la página | Varios textos nuevos |

**Recomendación:** empezar por la opción 1, porque reutiliza algo que ya funciona. La opción 2 solo si se necesita que la otra persona acepte.

## 5. Decisión

- [ ] Opción elegida: ______
- [ ] ¿El botón se llama "Agregar contacto" o "Seguir"? ______
- [ ] ¿Va en los resultados, en la vista previa, o en ambos? ______

## 6. Si se elige la opción 1 (plan, sin código todavía)

| Archivo | Cambio previsto |
|---|---|
| `js/modules/panel-usuario-1.js` | Botón en `abrirVistaPreviaPersona` y en la fila de resultados, reutilizando `toggleSeguirDesdePerfil` o `toggleSeguir` |
| `js/i18n-buscar-personas.js` | Texto nuevo del botón en los idiomas de la página (hoy: `eBP('mensaje')`, `eBP('vistaPrevia')`) |

Pruebas a hacer cuando exista el código:

- [ ] Buscar una persona, abrir su vista previa: aparece el botón.
- [ ] Tocarlo dos veces: pasa a "Siguiendo" y vuelve a su estado inicial.
- [ ] No aparece sobre uno mismo.
- [ ] Cambiar de idioma: el texto del botón se traduce.

## 7. Pendiente aparte (no se tocó en esta sesión)

Quedó sin aplicar el trabajo de traducir **barra lateral, pie de página, banner, patrocinadores y tooltips**: el entorno de trabajo se reinició y se perdieron esos cambios, que además estaban hechos sobre el zip viejo de septiembre. Hay que rehacerlo sobre el zip actual.
