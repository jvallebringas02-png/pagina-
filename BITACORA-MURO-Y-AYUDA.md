# Bitácora: muro de 6 por página + "Ayuda y legal" a la vista

**Estado:** probado en Node (20 archivos de pruebas, todos en verde; 37 pruebas nuevas) y con capturas en un Chromium sin conexión, con datos de ejemplo: escritorio de 1280×700 y celular de 390×800 con el menú abierto. **No probado en pueba02.** Hecho sobre `pagina--main.zip` del 01/12/2026, que ya traía los parches de idiomas, categorías y conteos por zona.

## Problema
Quien está en el panel tenía que recorrer todo el muro (10 publicaciones de unos 520–600 px cada una) para llegar a los enlaces del Libro de Reclamaciones, Términos, Seguridad y Contacto, que solo estaban en el pie.

## Qué cambió
1. **Muro de 6 por página** (`panel-usuario-1.js`, `feedTamanoPagina`: 10 → 6). El pie queda a unas 4,5 pantallas de 700 px, en vez de 7. No toca el orden ni la forma de las publicaciones; la función `feed_muro` de la base ya recibe la cantidad como parámetro, así que no hay SQL nuevo.
2. **Caché del muro:** la clave ahora lleva el tamaño de página (`remarket_feed_cache_p6_<usuario>`). Sin esto, quien ya tenía la primera página guardada habría visto 10 publicaciones hasta 24 horas más. `limpiarCacheFeed` sigue borrando todas las claves, incluidas las viejas.
3. **Bloque "Ayuda y legal"** en la columna derecha, **debajo del asistente** y encima de Patrocinadores: Libro de Reclamaciones, Comunícate con el Administrador, Términos y condiciones, Seguridad. Llaman a las mismas funciones del pie (`Institucional.*`) y se traducen con las mismas claves del pie (`footer_reclamos`, `footer_contacto`, `footer_terminos`, `quick_seguridad`), así que **no hay textos nuevos que traducir**.
4. **Copia para celular:** en pantallas de hasta 768 px la columna derecha completa se oculta (así estaba antes), por lo que el bloque desaparecería. Por eso hay una copia dentro del menú que se abre con el botón morado, justo debajo del menú principal. En escritorio esa copia no se ve.
5. **Botón verde de mensajes:** `aria-label="Mensajes"` (antes solo tenía `title`).
6. **Espacio abajo:** el pie tiene 90 px más de margen inferior y el paginador 70 px, para que el botón verde no tape la última línea ni el botón "›" en pantallas estrechas.

## Ajuste posterior: iconos
Al probar en pueba02 se vio que 📖, ✉️ y 📄 salían como cuadros vacíos en Windows/Brave (🔒 sí). Los emojis dependen de la fuente de cada equipo. Ahora los enlaces usan iconos de Font Awesome 6.4.0 (`fa-book`, `fa-envelope`, `fa-file-lines`, `fa-lock`), que la página ya carga y usa en otros botones. Solo cambian `index.html` y `css/estilos.css` (clase `.panel-ayuda-icono`). Se probó el código en Node, **no la imagen de los iconos**, porque el entorno de prueba no tiene internet para bajar Font Awesome: hay que mirarlo en pueba02.

**Aviso de subida:** este parche incluye `css/estilos.css` y debe quedar dentro de la carpeta `css`. La primera vez no se reemplazó y por eso los enlaces salieron sin estilo y repetidos.

## Decisiones
- **6 y no 5:** una publicación más por visita; el pie sigue cerca. Un solo número en el código si se quiere cambiar.
- **Debajo del asistente y no arriba:** arriba empujaba el asistente unos 270 px y su caja de escribir quedaba casi cortada en 700 px de alto.
- **Cuatro enlaces y no los ocho del pie:** con ocho, Términos y Privacidad quedaban fuera de la vista en pantallas bajas y Patrocinadores bajaba 450 px. El pie completo se mantiene.
- **Fotos del muro sin cambios** (cuadradas, máximo 380 px): achatarlas a 4:3 achica las fotos verticales, y en un mercado la foto vende. Si más adelante se quiere ganar espacio, bajar el máximo a 320 px las achica a todas por igual.

## Límites
- Las cifras de alto (520–600 px por publicación) son estimaciones a partir de capturas; no se midieron con tus publicaciones reales.
- Con 6 por página hay más páginas (unas 8 donde antes había 5). Paginar pide una consulta a la base por página.
- La Política de privacidad, Quiénes Somos, Danos tu opinión y el seguimiento del reclamo siguen solo en el pie.
- Si el Libro de Reclamaciones exige una posición o tamaño concretos por norma, conviene confirmarlo con un abogado; esto solo lo hace más fácil de encontrar.
- No se probó dentro de **Mensajes** en el celular (el botón verde podría quedar sobre el botón de enviar).

## Archivos
`index.html`, `css/estilos.css`, `js/i18n.js`, `js/modules/panel-usuario-1.js`, `pruebas/muro-y-ayuda.test.js`, esta bitácora.

## Limpieza que conviene que hagas tú (no la hice para no borrar tus archivos)
- `conteos-zona.test.js` en la raíz: es una copia del que ya está en `pruebas/`.
- `parche.diff` en la raíz: sobra.
- Los duplicados con "(1)" y `BITACORA-SEGURIDAD (4).md`.

## Cómo probar en pueba02
1. Entrar al panel: el muro muestra 6 publicaciones por página y el pie queda mucho más cerca.
2. Columna derecha: debajo del asistente están los 4 enlaces; cada uno abre lo mismo que el pie.
3. Cambiar el idioma de la página: los 4 enlaces cambian de idioma.
4. Celular: abrir el menú morado y ver los 4 enlaces debajo del menú; confirmar que el botón verde no tapa el pie ni el paginador.
5. Primera carga tras subir el cambio: debe verse 6, no 10.
