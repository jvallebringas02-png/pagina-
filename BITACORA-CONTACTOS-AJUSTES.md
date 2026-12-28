# Bitácora — Ajustes a los medios de contacto

**Base:** zip `pagina--main_4` (el más reciente). Solo se tocó `js/modules/contactos.js` y se agregó una prueba.

## Qué se cambió
1. **Correo igual que la base.** Antes la página aceptaba `a@b.c` y `ñandu@x.com`; la base los rechazaba y salía un aviso genérico. Ahora la página usa la misma regla que `medios_validos` (letras/números sin tildes ni ñ, y terminación de 2 letras o más) y explica el motivo.
2. **"Continuar" en Publicar guarda lo pendiente.** Si el selector de contacto está abierto, "Continuar" lo guarda primero. Si hay un error, se queda en Publicar con el aviso. Si el selector está cerrado, nada cambia. `guardar()` ahora devuelve `true`/`false`.

## Prueba
`node pruebas/contactos.test.js` → TODO BIEN (24 pruebas). Se verificó que falla si se quita cualquiera de los dos arreglos.

## Para probar en pueba02
- [ ] Configuración → contacto: escribir un correo `a@b.c` → avisa que no es válido.
- [ ] Publicar → "Cambiar" → marcar WhatsApp, escribir número → "Continuar" sin pulsar Guardar → pasa a la vista previa y el número queda guardado (volver a abrir Publicar y verlo en el resumen).
- [ ] Publicar → "Cambiar" → WhatsApp con letras → "Continuar" → se queda y muestra el aviso.
- [ ] Publicar con el selector cerrado → "Continuar" funciona como siempre.

## Pendiente
- Botón **Contactar** en el anuncio (cambio 3): todavía nadie ve estos contactos.
- Textos en otros idiomas.
- `pruebas/mensajes-otras-personas.test.js` busca `this.tiempoCorto`; el código ahora usa `self.tiempoCorto` (prueba vieja, no error de la página).
