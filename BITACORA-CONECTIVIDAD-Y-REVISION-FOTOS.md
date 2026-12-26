# Bitácora: revisión de fotos y conectividad

**Fecha:** 26/12/2026
**Para qué sirve:** saber dónde nos quedamos, a dónde vamos y cómo continuar.

## Dónde nos quedamos
El enlace de un anuncio (`?producto=ID`) ya lo abre **sin registro**. Probado.

## Qué se hizo
| Cambio | Dónde | Estado |
|---|---|---|
| Solo `rol_id = 4` aprueba fotos | Supabase, `fotos_es_admin()` | Aplicado |
| Función de revisión con IA (Groq) | Edge Function `revisar-foto` | Probada solo como administrador |
| Página de prueba | `prueba-fotos.html` | Probada |
| Pantalla para aprobar o rechazar | `revisar-fotos.html` | Probada (Aprobar) |
| Revisión al publicar, perfil y portada | `js/modules/panel-usuario-2.js` y `panel-usuario-3.js` | Falta probar |
| Límite de 20 fotos de chat en 24 h | Supabase, `limitar_fotos_chat()` | Instalado, falta probar |
| Abrir anuncio por enlace | `js/modules/enlace-anuncio.js` e `index.html` | Probado |

**Nota:** la bitácora `BITACORA-COLA-FOTOS-PASO-1.md` dice que el permiso usa `usuarios.es_admin`. En la base real usa `rol_id`. No volver a correr un SQL antiguo que permita los roles 3 y 4.

## Qué sigue, en orden
1. Probar publicar, foto de perfil y portada con un usuario normal.
2. WhatsApp, Facebook y otras redes en la ventana "Compartir".
3. Portada de la página (1200 × 630).
4. Foto y título de cada anuncio en la tarjeta de las redes (función en Vercel).
5. Preguntar al publicar por qué medio contactar (chat siempre, WhatsApp opcional).
6. Botón "Contactar" en el muro.
7. Guardar el registro de actividad.
8. Pantalla de estadísticas, solo para el administrador.

## Reglas conversadas
- Compartir: con o sin registro. Contactar: solo registrados.
- El chat de la página es sencillo; quien quiera más usa sus redes.
- La página será mundial.
- Los datos de actividad sirven para estadísticas y decisiones.

## Qué se guardará en el registro de actividad (todavía no programado)
Fecha y hora, acción (visita, compartir, intento, registro, contacto), anuncio y categoría, ciudad y país, usuario o visitante, medio, código del enlace y tipo de dispositivo.
**No** se guardan conversaciones, teléfonos, correos ni contraseñas.

## Pendientes para más adelante
- Publicación automática cuando se apruebe una foto dudosa.
- El filtro de fotos se hace desde la página y se puede saltar.
- Fotos del chat en carpeta pública; ver y ocultar las reportadas.
- Borrar la foto de perfil anterior al cambiarla.
- Avisar en la política de privacidad: envío de fotos a Groq y registro de actividad.
- Cambiar la contraseña que se escribió en el chat.

## Cómo continuar
1. Descargar el ZIP actual: GitHub, **Code → Download ZIP**.
2. En el chat, adjuntar el ZIP y esta bitácora.
3. Decir en qué paso de "Qué sigue" se quiere continuar.
