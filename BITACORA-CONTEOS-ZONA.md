# Bitácora: conteos de personas en los botones de zona (Buscar Personas)

**Estado:** probado en Node (18 archivos de pruebas, todas en verde) y se revisó con capturas de pantalla y en un Chromium sin conexión con un Supabase de mentira: los botones pasaron de `📍 Local` a `📍 Local (2)`, `🗺️ Regional (2)`, `🌎 País (3)`. **No probado en pueba02 con datos reales.** Se construye encima de `BITACORA-IDIOMAS-Y-CATEGORIAS.md`.

## Para qué
Quien no sabe usar la búsqueda no sabía que existían los botones ni cuánta gente había en cada zona. Ahora ve el número antes de tocar. "Local (0) · Regional (40)" explica por qué no ve a nadie cerca y le muestra a dónde ir con un toque.

## Qué cambió
- `motor-busqueda-personas.js`: función nueva `conteosZona(datos, {Interprete})`. Devuelve `{local, regional, pais, mundial}`. Cada nivel incluye al anterior. No se cuenta a quien busca ni a quien bloqueó. Si no se puede contar (quien busca no tiene localidad) devuelve `null`, **no 0**.
- `motor-busqueda-personas-datos.js`: función nueva `conteos(opciones)`. Usa la misma lectura y caché que la búsqueda, así que no agrega lecturas extra si ya se leyó hace poco. Si no se leen los perfiles, devuelve `null` (no dice "0 personas").
- `panel-usuario-1.js`: al abrir Buscar Personas se escribe el número dentro de los 3 botones que ya existían. Si hay `null`, el botón queda como siempre.
- Prueba nueva `pruebas/conteos-zona.test.js` (15 pruebas).

## Aspecto: que las opciones se vean como botones
Al mirar la pantalla como un novato, los ejemplos ("In Callao (2)") y los botones de la guía parecían texto suelto. Causa: usaban `var(--borde)`, una variable que **no existe** en `css/estilos.css` (solo existe `--borde-suave`), así que el borde no se dibujaba.
- Clase nueva `.opcion-busqueda` (borde y fondo morado claro, se llena de morado al pasar el mouse o con el teclado) para los ejemplos y para los botones de la guía / "Pero puedo mostrarte".
- Los botones de zona (`.compartir-filtro-zona`, también usados en Compartir) ahora tienen un borde de respaldo visible.
- Los números dentro de los botones de zona van en morado y en negrita.
- Archivos: `css/estilos.css`, `js/modules/panel-usuario-1.js`. 4 pruebas nuevas verifican la clase y los estilos (19 en total en `conteos-zona.test.js`).

## Decisiones
- **No se abre automáticamente en Local.** Lo había propuesto, pero filtrar sin que la persona lo pida podría esconder gente que sí quería ver. Los números ya muestran las opciones.
- **No agregué botón "Mundial".** El motor ya lo cuenta (`mundial`), pero los botones existentes comparten código con Compartir y no quise tocar eso sin probarlo. Queda el dato listo para cuando se decida.
- **No agregué texto nuevo** ("en tu ciudad no hay…"), para no abrir traducciones nuevas sin revisión. El número comunica lo mismo.

## Límites
- Los conteos se calculan al abrir la pantalla; si alguien nuevo se registra después, aparece al recargar o cuando venza la caché.
- "Regional" puede dar el mismo número que "Local" si todos están en la misma región. Es correcto, no un fallo.
- Solo en Buscar Personas del panel. Compartir y el buscador principal no tienen los números.
- Con muchos perfiles el conteo se hace en el navegador sobre los datos ya leídos; si la tabla crece mucho habrá que moverlo a una función de base de datos.

## Archivos
`js/modules/motor-busqueda-personas.js`, `js/modules/motor-busqueda-personas-datos.js`, `js/modules/panel-usuario-1.js`, `css/estilos.css`, `pruebas/conteos-zona.test.js`, esta bitácora.

## Cómo probar en pueba02
1. Entrar con sesión, ir a Buscar Personas: cada botón debe mostrar un número.
2. Con una cuenta **sin localidad**: los botones quedan sin número.
3. Tocar "Local": la lista debe tener tantas personas como indica el número.
