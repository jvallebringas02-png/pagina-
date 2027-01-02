# Compartir: matriz de personas en el muro (2 ene 2027)

Hecho sobre el zip `pagina--main_31` (1 ene 2027).

## Qué cambia
- Al pulsar **Compartir → Promocionar** ya no sale el botón «Elegir personas» ni la ventana vieja. Sale una **matriz en el centro del muro**, y el asistente de la derecha guía.
- La matriz: buscador, rubro, lugar (Mi ciudad / Mi región / Mi país / Todo el mundo, con conteo), tarjetas de 5 en 5 con Anterior/Siguiente.
- Cada tarjeta: nombre, ciudad y país, qué vende (rubros y nº de anuncios aprobados) y **Actividad** (vistas y me gusta de sus anuncios; «activo hoy/esta semana» solo si existe `ultima_conexion`).
- Se elige a mano (máx. 10 por envío) y se envía con el mismo método de siempre: `PanelUsuario.enviarCompartirMensajePrivado`. No usa `promocionar` (sigue cerrada).
- Nunca muestra teléfono ni correo.
- Arreglado el salto hacia arriba al pulsar Compartir (ahora descuenta la barra morada).
- Si algo falla al cargar la matriz, queda el botón viejo como respaldo.

## Archivos
- NUEVO `js/modules/compartir-matriz.js`
- NUEVO `pruebas/compartir-matriz.test.js` (34 comprobaciones)
- CAMBIADO `js/modules/compartir-muro.js` (bloque persona + scroll)
- CAMBIADO `js/modules/motor-busqueda-personas-datos.js` (añade `leerDatos`)
- CAMBIADO `index.html` (una línea `<script>` antes de compartir-muro.js)

## Pendiente (no incluido)
- Límite por día en la base de datos (nuevas personas / contactos vistos); faltan los números.
- Botón «Contacto» externo y «Muro».
- Reputación real (valoraciones). Ahora solo se llama «Actividad».
- Si `perfiles_publicos` no trae `ultima_conexion`, no sale «activo hoy» (no se inventa).
