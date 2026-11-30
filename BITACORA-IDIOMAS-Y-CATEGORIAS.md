# Bitácora: idiomas en la búsqueda de personas + categorías al publicar

**Estado:** probado con las pruebas en Node (17 archivos, todas en verde) y cargando `index.html` en un Chromium sin conexión (la página carga, los módulos existen, el selector y el buscador responden; solo fallan los scripts externos de internet, que ahí no se pueden bajar). **No probado en pueba02 todavía.** Hecho sobre `pagina--main_26.zip`.

## Parte 1 — La guía y la búsqueda entienden los idiomas de la página
Antes solo el español se entendía: "find Mario near me" o "近くのマリオ" se tomaban como un nombre raro.

- **Archivo nuevo `js/modules/interprete-idiomas.js`**: por idioma, las formas de decir "cerca de mí", "los más nuevos", "quién vende X", "verificados / con foto" (no existe), y las palabras de pedido que nunca son un nombre. Idiomas: en, fr, pt, de, it, nl, ru, zh, ja, ko, ar, hi, bg, tr (14 de 17; quechua y aimara siguen en español).
- `interprete-busqueda-personas.js`: usa esa tabla solo si el interruptor `ampliar` está encendido; las letras de cualquier escritura se conservan (kana, hangul, cirílico, hindi ya no se rompen); una palabra con mayúscula nunca se descarta (Sara, Ara, Sean, Ma Yun).
- `motor-busqueda-personas.js`: los nombres en ruso, chino, árabe, hindi, japonés o coreano ahora se pueden **encontrar** (antes solo se guardaban a-z).
- Ajustes de la simulación: "i want to see people near my house", "anyone selling laptops" y turco "yakınımdaki" ya funcionan; palabras de pedido sueltas ("of", "moi", "les") ya no producen el aviso "no entendí" cuando la búsqueda está clara. "o cuidad" sigue avisando.
- `index.html`: una línea para cargar el archivo nuevo (antes del intérprete).

**Resultados:** 20 de 20 frases nuevas de la simulación; 17 de 20 en frases que nunca vi antes de afinar (estimación honesta de uso real: 80–90 %).

## Parte 2 — Categorías
- **Una sola función** `BuscadorMotor.categoriaDeTexto` (buscador.js) decide la categoría para publicar y para buscar productos. Sin tildes ("cámara"), palabra completa ("autor" ya no es "auto"), singular/plural ("zapatos", "televisores"), frases ("texto escolar") y **gana la primera palabra** del título ("Mesa para laptop" → Hogar). El título manda sobre la descripción.
- Vocabulario ampliado en **español e inglés** (había 27 palabras que acertaban; ahora 38–39 de las de la prueba).
- **Al publicar:** el selector empieza en **"Elige una categoría"** (ya no se queda en "Tecnología" sin decirlo) y publicar lo exige. Si la persona elige la categoría a mano, el sistema ya no se la cambia. El texto está en 15 idiomas (quechua y aimara usan español).
- El motor de **personas** conserva su tabla corta: al probar con la función nueva, "plomero" traía a cualquiera con un servicio. Queda como estaba.
- Prueba nueva que **falla si el selector de index.html y la lista del buscador se separan** ("Otros" es la excepción).

## Archivos cambiados
`index.html`, `js/i18n.js`, `js/modules/buscador.js`, `js/modules/interprete-busqueda-personas.js`, `js/modules/motor-busqueda-personas.js`, `js/modules/panel-usuario-3.js`; nuevos: `js/modules/interprete-idiomas.js`, `pruebas/idiomas-busqueda.test.js`, `pruebas/categorias.test.js`.

## Límites (para que no sorprendan)
- Las frases de los idiomas las escribí yo; **falta que un hablante las revise**, sobre todo ar, hi, bg, tr, ko, ja, zh, ru. Lo mismo "Elige una categoría".
- Quechua, aimara y cualquier otro idioma no están en el reconocimiento.
- Sin categoría: piano, gatos, perros, "mapa de Europa"… quedan para que la persona elija.
- Palabras compuestas ("autobús") hay que listarlas; se agregaron las más comunes.
- Las publicaciones viejas con categoría que no está en el selector (p. ej. "Transporte") al editar piden elegir una.
- El vocabulario en inglés es de uso común; otros idiomas no tienen sugerencia de categoría.

## Cómo probar en pueba02
1. Buscar personas: `find Mario near me`, `покажи людей рядом`, `anyone selling laptops`, `kiero ver gente` (debe preguntar con botones).
2. Publicar sin elegir categoría → debe pedir "Elige una categoría".
3. Publicar "Mapa de Europa" → no sugiere nada; "Mesa para laptop" → sugiere Hogar; "Cámara Canon" → Tecnología; elegir una categoría a mano y seguir escribiendo → no la cambia.
4. Buscar "uvas" → debe encontrar publicaciones de Agro.
5. Cambiar el idioma de la página y abrir Publicar → el texto de "Elige una categoría" cambia.
