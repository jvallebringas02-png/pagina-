> **Estado (27/11/2026): LISTO Y PROBADO EN NODE; FALTA PROBARLO EN LA PÁGINA DE PRUEBA.** No resuelve *por qué* fallaron las lecturas a Supabase en la captura (eso sigue sin diagnosticar).

# Bitácora — Aviso de "no pude leer los datos" en todos los idiomas, y menú "Usuarios bloqueados"

**Base:** zip `pagina--main_1.zip` (con los parches 1 a 4). **Origen:** captura de `pueba02.vercel.app` con la página en inglés, buscando `maria`.

## 1. Qué se vio
Con la página en inglés, la búsqueda mostró: `I understood: Name: maria` + *"No pude leer todos los datos (perfiles, productos, localidades, bloqueados). Intenta de nuevo en un momento."* + `I found nobody with Name: maria.` + `Try one of these:` vacío.
Es decir: las **4 lecturas a Supabase fallaron**, y la página, en vez de decirlo, afirmó que no existía nadie con ese nombre.

## 2. Qué se cambió
| Problema | Arreglo | Archivo |
|---|---|---|
| El aviso salía **en español** en una página en inglés (estaba escrito a mano en el motor de datos) | Dos textos nuevos, `errorLectura` y `errorLecturaParcial`, en los **15 idiomas** de la búsqueda | `js/i18n-buscar-personas.js`, `js/modules/motor-busqueda-personas-datos.js` |
| Sin datos decía "no encontré a nadie con Nombre: …" | Si fallan los perfiles o 3 o más lecturas, el **mensaje** pasa a ser "No pude cargar los datos…", `requiere = 'datos'`, sin "Try one of these" ni botones. Si falla solo una lectura secundaria, el resultado se muestra normal con el aviso traducido | `motor-busqueda-personas-datos.js` |
| El aviso listaba nombres de tablas (`perfiles, productos…`) | Ya no; el detalle queda en la consola (`console.warn`) | `motor-busqueda-personas-datos.js` |
| El menú **"Usuarios bloqueados"** quedaba en español | `menu_bloqueados` en los 17 idiomas de `UI_TRANSLATIONS` y entrada en el mapa del menú. El título del panel de bloqueados usa el mismo texto | `js/i18n.js`, `js/modules/panel-usuario-1.js` |

Sin el archivo de idiomas, el aviso cae a español (nunca muestra la clave suelta).

## 3. Pruebas
- Nueva `pruebas/errores-lectura.test.js`: **84 de 84** (15 idiomas × claves, fallo total, fallo parcial, "solo perfiles", idioma desconocido, sin fallos, 17 idiomas del menú).
- Se actualizaron 2 pruebas viejas que exigían el comportamiento anterior (el aviso con nombres de tablas): `motor-busqueda-personas-datos.test.js` y `busqueda-por-capas.test.js`.
- Las otras 12 suites y `simulacion-completa.js` (64 de 64) siguen en verde.

## 4. Límites
- **Traducciones escritas por mí, sin revisión de nativos** (los 14 idiomas distintos del español). Quechua (`qu`) y aimara (`ay`) usan el texto en español en el menú.
- Dentro del panel "Usuarios bloqueados" solo se tradujo el **título**; sus descripciones y mensajes siguen en español.
- **Causa del fallo de lectura: sin diagnosticar.** `cargar()` es idéntico al del 16/11, cuando funcionaba. Hay que mirar la consola o Network (`supabase`) al repetir la búsqueda.

## 5. Subir
Reemplazar: `js/i18n.js`, `js/i18n-buscar-personas.js`, `js/modules/motor-busqueda-personas-datos.js`, `js/modules/panel-usuario-1.js`, `pruebas/motor-busqueda-personas-datos.test.js`, `pruebas/busqueda-por-capas.test.js`. Nuevo: `pruebas/errores-lectura.test.js`. Volver atrás: restaurar los 4 archivos de `js/`. Sin cambios en Supabase.

## 6. Cómo comprobarlo en la página de prueba
- [ ] Recarga con Ctrl+F5; menú en inglés: debe decir **Blocked users**; en francés, **Utilisateurs bloqués**.
- [ ] Si vuelve a fallar la lectura: el mensaje sale en el idioma de la página y **no** dice "no encontré a nadie".
- [ ] Búsquedas normales (`Ana Torres`, `@usuario`, `personas`) siguen igual.

## 7. Pendientes
- [ ] Diagnosticar el fallo de lectura de Supabase (consola/Network).
- [ ] Cambiar "con Nombre: X" por "con el nombre X" en las frases de "no encontré" (15 idiomas).
- [ ] Traducir el resto del panel "Usuarios bloqueados".
- [ ] Las 10 frases que aún se buscan como nombre (`donde esta Maria`, `vecinos mios`, `kjhsdf qwe`…).
- [ ] Revisión de nativos de los textos nuevos.
