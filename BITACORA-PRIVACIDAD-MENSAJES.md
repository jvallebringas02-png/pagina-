# Bitácora — Privacidad de mensajes (15/12/2026)

**Estado (actualizado 16/12/2026):** el SQL YA SE CORRIÓ en Supabase y se probó con datos reales: la función `puede_escribirle` hace lo esperado en 6 situaciones (sin bloqueos, yo bloqueé, me bloquearon, «solo seguidos» sin y con seguimiento, y «yo la sigo pero ella a mí no» se rechaza); la seguridad por filas está activa en `conversaciones` y `mensajes`; la política de crear conversaciones exige `puede_escribirle` y la de enviar/editar mensajes exige `conversacion_sin_bloqueo` (Partes 1, 2 y 3 aplicadas). **Pendiente:** la prueba de punta a punta desde el sitio con dos cuentas reales. (Antes: «El SQL NO se ha corrido todavía».)
**Base:** zip `pagina--main_3` + exportación `pg_policies` del 15/12/2026 (tablas `conversaciones`, `mensajes`, `bloqueados`, `seguidores`; la exportación es completa para esas 4).

## 1. Qué mostraron las políticas

| # | Hallazgo | Gravedad |
|---|---|---|
| 1 | `conversaciones` INSERT: solo exige `comprador_id = yo` **o** `vendedor_id = yo`. **Nadie revisa** si la otra persona te bloqueó o si solo recibe de quien ella sigue. Cualquiera puede abrir chat con cualquiera (incluso con "Otras personas"). | **Alta** |
| 2 | `mensajes` UPDATE ("Emisor edita sus mensajes"): `with check` solo pide `emisor_id = yo`. Alguien puede **cambiar `conversacion_id`** de su mensaje y meterlo en una conversación ajena (el mismo hueco que ya se cerró en el INSERT el 04/12). | Media |
| 3 | Un bloqueo no corta los chats que **ya existían**: el bloqueado puede seguir escribiendo en el chat viejo. | Media |
| 4 | `conversaciones` **no tiene política UPDATE**. El código hace `update({ updated_at })` en 3 sitios (`panel-usuario-3.js`: enviar foto, enviar mensaje, compartir). Si no hay un disparador (trigger), **fallan en silencio** y la lista de chats no sube el chat con mensaje nuevo. Ver sección 5. | Baja (se ve, no es de seguridad) |
| 5 | `bloqueados`: 2 políticas repetidas (`bloqueados_borrar_propios`, `bloqueados_ver_propios`). Sin riesgo. | Limpieza |

Bien: `mensajes` INSERT y SELECT ya exigen ser parte de la conversación; `seguidores` y `bloqueados` solo dejan escribir lo propio. "Marcar leído" va por la función `marcar_leido` (no se ve afectada).

## 2. Qué se hizo

### 2.1 Supabase (`sql/privacidad-mensajes.sql`, por partes)
- **Parte 0:** consulta de solo lectura que confirma que existen las columnas.
- **Parte 1:** función `puede_escribirle(otro)` + nueva política INSERT de `conversaciones`. Rechaza si: es uno mismo, hay bloqueo en cualquier sentido, o el destinatario tiene "Solo personas que sigo" y **no sigue** a quien escribe. (`privacidad_mensajes` = `todos` por defecto o `solo_seguidos`; "solo personas que sigo" significa que *él* solo recibe de quienes *él* sigue.)
- **Parte 2:** el UPDATE de mensajes exige que, tras editar, el mensaje siga en una conversación donde la persona participa.
- **Parte 3 (opcional):** el bloqueo también corta chats ya abiertos (`conversacion_sin_bloqueo`).
- **Parte 4 (opcional):** borra las 2 políticas repetidas de `bloqueados`.
- Cada parte trae su bloque **VOLVER ATRÁS** al final del archivo.

### 2.2 Página (`js/modules/panel-usuario-3.js`)
- Nueva `_esRechazoPrivacidad(e)`: detecta el error de Supabase "row-level security" (código 42501).
- `iniciarConversacionDirecta`: si lo rechaza la regla, dice **«Esta persona no recibe mensajes nuevos de ti.»** (antes habría salido el texto técnico). **A propósito no dice si es por bloqueo o por privacidad**, para no revelar quién bloqueó a quién.
- Compartir por mensaje privado (`enviarCompartirMensajePrivado`): si una persona no recibe, se **salta y se sigue con las demás**, y sale un solo aviso («2 enviadas · 1 persona no recibe mensajes nuevos de ti.»). Antes un solo rechazo habría cortado todo el envío.
- Pruebas: `pruebas/mensajes-privacidad.test.js` (19).

## 3. Orden para correr el SQL
1. Parte 0 → debe salir 2 filas (usuarios) y 4 filas (bloqueados/seguidores). Si no, avisar.
2. Parte 1 → luego **probar** (sección 4).
3. Parte 2.
4. Partes 3 y 4 si se quieren.
5. Subir `panel-usuario-3.js` a GitHub (puede ir antes o después del SQL; sin el SQL no cambia nada para el usuario).

## 4. Pruebas con dos cuentas (A = tú, B = la otra)
| Prueba | Debe pasar |
|---|---|
| B tiene "Cualquier persona". A le escribe desde su perfil | Se abre el chat |
| B cambia a "Solo personas que sigo" y **no** sigue a A. A busca a B (Otras personas o perfil) y pulsa para escribir | Aviso «Esta persona no recibe mensajes nuevos de ti.» y **no** se crea chat |
| B sigue a A. A vuelve a intentar | Se abre el chat |
| B bloquea a A. A intenta abrir chat con B (que no tenían) | Mismo aviso |
| (con Parte 3) A y B ya tenían chat; B bloquea a A; A escribe | No se envía (aviso genérico de error de envío) |
| A y B ya tenían chat, B cambia a "solo seguidos" sin seguir a A. A escribe en el chat viejo | **Sí se envía** (la privacidad solo se aplica a chats *nuevos*; es decisión de diseño, ver sección 6) |
| A edita un mensaje suyo | Se edita normal |
| Compartir una publicación con B (que no recibe) y con C (que sí) | C la recibe; sale un solo aviso con "1 persona no recibe…" |
| Marcar leído / contador rojo | Sigue funcionando igual |

## 5. Pendiente de comprobar: ¿sube el chat al recibir un mensaje?
Con 2 cuentas, mandar un mensaje en un chat viejo y ver si ese chat pasa arriba de la lista. Si **no** sube, correr:

```sql
select tgname from pg_trigger where tgrelid = 'mensajes'::regclass and not tgisinternal;
```
Si no hay un disparador que actualice `conversaciones.updated_at`, hay que crear uno (o una política UPDATE segura). **No se incluyó aquí porque primero hay que ver si ya existe.**

## 6. Decisiones y límites
- **Privacidad "solo seguidos" solo en chats nuevos.** En chats que ya existen se aplican solo los bloqueos (Parte 3). Si se quiere cortar también por privacidad, se amplía la función.
- **Avisos solo en español** (como el resto de este bloque). Pendiente: los 17 idiomas.
- **No se oculta a la persona** en los resultados de "Otras personas": se la ve, pero al pulsar no se puede abrir el chat. Ocultarla requiere leer su privacidad desde la página (la vista pública no la trae) → una función SQL más. Queda como mejora.
- `puede_escribirle` asume `usuarios.id = auth.uid()` (el código ya lo da por hecho).
- Un usuario con la regla nueva **sigue pudiendo ver** perfiles y seguir a otros; esto solo limita **abrir chats nuevos**.

## 7. Archivos
- `sql/privacidad-mensajes.sql` (nuevo; se corre en Supabase. **No hace falta subirlo a GitHub**: lo que está en el repo, Vercel lo publica en el sitio)
- `js/modules/panel-usuario-3.js`
- `pruebas/mensajes-privacidad.test.js` (nuevo)
- `BITACORA-PRIVACIDAD-MENSAJES.md`

Este parche **suma** al anterior (`mensaje-perfil-y-limpieza-parche.zip`, que cambia `panel-usuario-2.js`); no se pisan.

## 8. Cómo volver atrás
- SQL: bloque "VOLVER ATRÁS" del propio archivo, por partes.
- Página: subir la versión anterior de `panel-usuario-3.js`.
