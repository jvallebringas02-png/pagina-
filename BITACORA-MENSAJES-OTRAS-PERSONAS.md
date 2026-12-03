# Bitácora: buscador híbrido de Mensajes (chats + "Otras personas") — 03/12/2026

## Qué hace
El cuadro "Buscar en mensajes" sigue filtrando tus chats al instante. Además, con 2 o más letras y tras 0,5 s sin escribir,
busca personas con el motor por capas (canal `panelChat`) y las muestra debajo, en "Otras personas".

- Máximo 5 personas. No salen: tú, los que bloqueaste, ni quienes ya tienen chat en la lista.
- Al tocar una persona: `iniciarConversacionDirecta` (abre el chat existente o crea uno nuevo).
- "Ver más en Buscar Personas": lleva lo escrito a la pantalla Buscar Personas y busca allí.
- Si no hay chats ni personas: una línea ("No encontré chats ni personas con «x»") y el botón "Buscar «x» en Buscar Personas".

## Arreglos chicos incluidos
1. Sin fecha en chats que no tienen mensajes (antes mostraba la fecha de creación).
2. El cuadro de Mensajes ahora es `type="search"` con `name="buscar-mensajes-<modo>"` y `autocorrect="off"`, igual que el de Buscar Personas.
   (El aviso "Nuevo alias de correo" de Brave es de Brave; esto solo reduce que lo tome por un campo de correo.)
3. `iniciarConversacionDirecta` ya no crea un chat NUEVO con alguien que bloqueaste tú.

## Archivos
- `js/modules/panel-usuario-3.js` (funciones nuevas `_otrasPersonasMensajes`, `abrirChatConPersonaDesdeBuscador`, `verMasEnBuscarPersonas`)
- `css/estilos.css` (bloque `.conv-otras*` al final)
- `pruebas/mensajes-otras-personas.test.js` (16 pruebas nuevas)

## PENDIENTE (no se hizo)
- **Privacidad en la base de datos.** `privacidad_mensajes = 'solo_seguidos'` y "te bloqueó a ti" NO se revisan en el código de la página
  (la otra persona no es legible desde aquí). Hace falta una regla en Supabase (política RLS o función) sobre `conversaciones`.
  Falta el resultado de la consulta `pg_policies` para escribirla bien. Hasta entonces, no publicar a producción "Otras personas".
- Mejorar el algoritmo de personas (errores de escritura, varios nombres) — no incluido.
- Textos nuevos en los 17 idiomas: los textos de este parche están en español (como "Buscar en mensajes" y "No hay chats con ese filtro").
