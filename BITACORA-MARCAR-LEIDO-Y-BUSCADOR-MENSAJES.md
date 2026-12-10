> **Estado: "LEÍDO" ARREGLADO Y PROBADO CON DOS CUENTAS. Falta cerrar la prueba de editar/borrar. El buscador unificado de Mensajes está solo DISEÑADO (sin código).**

# Bitácora — Mensajes: "leído" que no se guardaba y diseño del buscador de Mensajes

**Fecha:** 08/12/2026
**Cuentas de prueba:** daniel (Brave) y jose (Edge), dos sesiones abiertas a la vez en pueba02.vercel.app.
**Archivos tocados:** `js/modules/panel-usuario-3.js`, `js/modules/auth-modales.js`.
**Cambio en Supabase:** función `marcar_leido(uuid)`.

---

## 1. Qué se vio

1. daniel le escribió "hola que tal" a jose. Llegó al instante, con el 1 rojo en el menú Mensajes, en la campana y en el botón verde.
2. jose abrió el chat y leyó el mensaje. Los globitos **seguían en 1**.
3. Después de F5 seguían en 1. Se repitió con otro "hola" y pasó lo mismo.
4. Consulta en Supabase (`select id, leido, emisor_id, created_at from mensajes order by created_at desc limit 5;`): el mensaje de daniel de las 20:07 UTC (3:07 p. m. Lima), ya leído en pantalla, tenía `leido = false`.

## 2. Por qué pasaba

- El código marcaba el mensaje con un `UPDATE` directo (`update({ leido: true })`).
- La tabla `mensajes` no tenía una política UPDATE que dejara al receptor hacerlo, así que Supabase lo rechazaba.
- El código **no revisaba el error**. Falló en silencio: en pantalla el globito parecía bajar y al recargar volvía.
- Estaba previsto en `BITACORA-MENSAJES-VENTANA-Y-PAGINA.md` (sección 7) y `BITACORA-MENSAJES-PENDIENTES.md` (sección 2.4).

## 3. Qué se hizo

### 3.1 Supabase: función `marcar_leido`

Se usó una función y no una política UPDATE simple, porque RLS **no limita columnas**: una política UPDATE dejaría al receptor reescribir el texto del mensaje del otro. La función solo toca `leido`, solo en conversaciones donde el usuario participa y solo en mensajes que no son suyos.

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

### 3.2 Código: 3 sitios pasan a `supabase.rpc('marcar_leido', { p_conversacion: id })`

| # | Archivo | Dónde | Cuándo se ejecuta |
|---|---|---|---|
| 1 | `panel-usuario-3.js` | `abrirConversacion` (antes línea 1085) | Al abrir un chat |
| 2 | `auth-modales.js` | canal en vivo (antes línea 422) | Llega un mensaje y el chat está abierto con la pestaña visible |
| 3 | `auth-modales.js` | `visibilitychange` (antes línea 498) | Al volver a la pestaña con un chat abierto |

En los tres, si Supabase devuelve error, ahora sale en la consola: `No se pudo marcar como leído:` con el motivo. Ya no falla en silencio.

## 4. Cómo revertir

- **Supabase:** `drop function marcar_leido(uuid);`
- **Código:** devolver `panel-usuario-3.js` y `auth-modales.js` a la versión anterior de GitHub.

Si se revierte la función y no el código (o al revés), vuelve el fallo de los globitos o aparece el error en consola.

## 5. Resultado de la prueba

- [x] jose abre el chat: los globitos bajan a 0 y se quedan en 0 después de F5.
- [x] El "hola" de daniel pasa a `leido = true` en Supabase.
- [x] En los mensajes de jose se ven las palomitas: **una** = enviado, **dos azules** = leído por daniel.
- [x] daniel ve 1 en menú, campana, botón verde, chat "jose daniel" y pestaña "No leídos (1)" mientras no abre el chat.
- [ ] Probar el lado de daniel al abrir el chat de jose (globitos a 0, punto azul fuera, F5, palomitas azules en Edge).
- [ ] Probar mensaje en vivo con el chat abierto (sitio 2) y volver a la pestaña (sitio 3).

## 6. Pendiente: editar y borrar mensajes

- El lápiz (`editarMensajeChat`) y el basurero (`borrarMensajeChat`) aparecen solo debajo de **los mensajes propios**, en tamaño muy pequeño.
- El basurero **no borra el mensaje de verdad**: hace `update({ eliminado: true })`. El texto sigue guardado en Supabase y el administrador lo puede recuperar con:
  `update mensajes set eliminado = false where id = '...';`
- Pregunta al usuario: "¿Eliminar este mensaje para ambos?". Borra **un solo mensaje**, no la conversación.
- Ambos hacen UPDATE, así que **probablemente fallan por la misma causa**. Falta confirmarlo.
- [ ] Prueba: editar el último "hola" a "hola editado", F5, ¿se quedó? Borrarlo, F5, ¿siguió borrado?
- [ ] Si fallan: política UPDATE solo para el emisor (`emisor_id = auth.uid()` en `using` y `with check`) y un trigger que impida cambiar `emisor_id`, `conversacion_id` y `created_at`. Ver `BITACORA-MENSAJES-PENDIENTES.md`, sección 2.4.

## 7. Borrar conversación (no existe todavía)

- El menú ⋯ del chat solo tiene: buscar en la conversación, traducción, reportar usuario y bloquear usuario.
- El único "¿Borrar conversación?" del código (`event-controller.js`) es el botón "Limpiar Conversación" del **Asistente IA**, que no tiene relación con los chats entre personas.
- **Recomendación:** ocultarla solo para uno mismo (marca en la base de datos), con confirmación. Si el otro escribe de nuevo, reaparece.
- **No hacer** `DELETE` real: no se puede deshacer y se pierde evidencia si hay un reporte.

## 8. Diseño: buscador de Mensajes unificado (sin código todavía)

Idea del usuario: el cuadro "Buscar en mensajes" debe mostrar **todo junto, como Facebook** (sus chats y otras personas), con el **Asistente IA guiándolo con mensajes**.

### 8.1 Qué se muestra

1. **Tus chats** que coinciden (nombre de la persona o producto). Salen al instante, ya están cargados.
2. **Otras personas** (máximo 5), con el motor de Buscar Personas. Sin bloqueados ni el propio usuario. Al tocar una, se abre un chat nuevo (misma función que "Nuevo mensaje").
3. Enlace **"Ver más en Buscar Personas"** al final.

### 8.2 Según lo que escribe

| Escribe | Sin Enter | Con Enter |
|---|---|---|
| Nada | Todos sus chats | Mensaje guía del Asistente |
| 1 letra | Solo chats | Personas con esa inicial (máx. 5) y enlace "Ver más" |
| 2 o más letras | Chats y personas juntos (con espera de 0,5 s) | Igual; si las reglas no entienden la frase, entra la IA |
| Frase con lugar o servicio ("zapatos en Lima") | Las reglas leen la frase y el motor busca | Si no la entienden, la IA llena la ficha o abre el Asistente |

### 8.3 Reglas de costo

- La IA **nunca** se llama letra por letra: solo con Enter y solo si las reglas devuelven confianza `baja`.
- Las reglas (`interprete-busqueda-personas.js`) son gratis y cubren la mayoría de los casos.
- La IA solo llena la ficha de intención (`BITACORA-CONTRATO-UNICO-INTENCION.md`); `sanear()` descarta lo inválido. No escribe consultas.
- Espera de 0,5 s antes de consultar personas y tope de 5 resultados.
- No se lee dentro de los mensajes (buscar "50 soles" en el contenido de un chat queda como mejora futura).

### 8.4 Mensajes guía del Asistente (texto fijo, traducible a los 17 idiomas)

| Situación | Mensaje |
|---|---|
| Vacío + Enter | "Escribe un nombre o lo que buscas. Ej: zapatos en Lima." |
| 1 letra, ningún chat | "Sigue escribiendo, o pulsa Enter para buscar personas que empiezan con 'm'." |
| Nada coincide | "No encontré a nadie con 'xyz'. Prueba con otro nombre, o dime qué buscas y te ayudo." |
| Las reglas entienden la frase | "Buscando quién vende zapatos en Lima…" |
| Personas sin chat | "No tienes chats con 'Mario'. Estas personas sí están en la página." |
| La IA ve una pregunta | "Eso lo puedo responder yo. ¿Abro el Asistente?" |
| Falla la búsqueda o la cuota | "No pude buscar ahora. Inténtalo en un momento." |

Son textos fijos: no gastan cuota de Groq y se traducen una sola vez.

### 8.5 Contactos

La página **no tiene lista de contactos aparte** de los chats. Los "contactos recientes" (`obtenerContactosRecientes`, `panel-usuario-2.js`) salen de las conversaciones. Por eso solo hay dos destinos: tus chats y Buscar Personas.

## 9. Aviso de Brave en el cuadro "Buscar en mensajes"

- El cuadro de Brave "Nuevo alias de correo electrónico" es una función propia de Brave (Email Aliases, desde la versión 1.94), no de la página ni de una extensión.
- Aparece en "Buscar en mensajes" y no en Buscar Personas porque el primero es `type="text"` sin `name` y sin `autocorrect`.
- **Cambio propuesto** (`panel-usuario-3.js`, línea 878): `type="search"`, `name="buscar-mensajes-panel"` (o `'buscar-mensajes-' + modo`) y `autocorrect="off"`. Lo mismo en el cuadro "Buscar en esta conversación" (línea 1006).
- No está garantizado que lo quite del todo: Brave no publica la regla. Si sigue saliendo, no vale la pena usar trucos como `readonly`.
- En el navegador propio se puede apagar en `brave://settings/email-aliases`.

## 10. Orden propuesto de trabajo (un parche a la vez, probando cada uno)

1. [x] Marcar como leído (esta bitácora).
2. [ ] Cerrar la prueba de editar/borrar y arreglarlos si fallan.
3. [ ] Parche chico del buscador: botón "Buscar 'Mario' en Buscar Personas", idiomas, atributos del cuadro (sección 9), esconder el globito rojo cuando marca "0", y la fecha (por aclarar a qué arreglo se refería).
4. [ ] Borrar conversación (ocultar solo para uno mismo).
5. [ ] Cambiar las ventanas del navegador ("pueba02.vercel.app dice") por cajas propias de la página, traducibles.
6. [ ] Buscador unificado de Mensajes con el Asistente guiando (sección 8).

Cada parche va separado, para que si algo falla se sepa de cuál viene.

## 11. Detalles pequeños anotados

- El globito rojo del menú Mensajes muestra "0" en vez de esconderse.
- El lápiz y el basurero son muy pequeños y cuesta verlos.
- Las ventanas del navegador para editar y confirmar se ven poco cuidadas y no se traducen.
- Nombres "amerrica amerrica" y "america america" en la lista de chats: revisar en `usuarios` (ya anotado en `BITACORA-MENSAJES-VENTANA-Y-PAGINA.md`).
