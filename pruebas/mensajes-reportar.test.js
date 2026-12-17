// Pruebas: avisos claros al fallar un envío + reportar un mensaje concreto (código y SQL). Ejecutar: node pruebas/mensajes-reportar.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const j2 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-2.js'), 'utf8');
const j3 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const sql = fs.readFileSync(path.join(raiz, 'sql/reportar-mensaje.sql'), 'utf8');
const ejecutable = sql.split('-- VOLVER ATRÁS')[0];
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }
function extraer(src, nombre) {
    const ini = src.indexOf('\n    ' + nombre + ':') + 1;
    if (ini === 0) throw new Error('no existe ' + nombre);
    return src.slice(ini, src.indexOf('\n    },', ini) + 6);
}

// --- avisos de error del envío
const P = eval('({' + extraer(j3, '_esRechazoPrivacidad') + ',\n' + extraer(j3, '_textoErrorEnvioChat') + '})');
t('bloqueo/privacidad (42501): aviso amable', P._textoErrorEnvioChat({ code: '42501', message: 'x' }) === 'Esta persona no recibe mensajes nuevos de ti.');
t('row-level security: aviso amable', P._textoErrorEnvioChat({ message: 'new row violates row-level security policy' }) === 'Esta persona no recibe mensajes nuevos de ti.');
t('el aviso no revela quién bloqueó', !/bloque/i.test(P._textoErrorEnvioChat({ code: '42501' })));
t('disparador de moderación (23514): aviso de contenido no permitido', /no está permitido/.test(P._textoErrorEnvioChat({ code: '23514', message: 'Contenido no permitido' })));
t('otro error: se sigue mostrando el motivo', P._textoErrorEnvioChat({ message: 'fallo de red' }) === 'Error al enviar: fallo de red');
t('error vacío no revienta', /Error al enviar/.test(P._textoErrorEnvioChat(null)));
t('enviarMensajeChat usa el aviso amable', extraer(j3, 'enviarMensajeChat').includes('this._textoErrorEnvioChat(e)'));
t('la foto rechazada por privacidad da el aviso amable', /if \(this\._esRechazoPrivacidad\(error\)\)[^\n]*no recibe mensajes nuevos de ti/.test(j3));

// --- la bandera para reportar
t('los mensajes RECIBIDOS tienen 🚩 que llama a reportarMensajeChat', /!esMio \? '<div class="chat-bubble-acciones"[^\n]*reportarMensajeChat/.test(j3));
t('los mensajes propios siguen con editar/borrar', j3.includes('editarMensajeChat') && j3.includes('borrarMensajeChat'));
const rep = extraer(j3, 'reportarMensajeChat');
t('no se puede reportar un mensaje propio desde la página', rep.includes('msg.emisor_id === usuarioActual.id'));
t('abre el cuadro con el id del mensaje y de quien lo escribió', rep.includes('abrirModalReportarMensaje(msg.id, msg.emisor_id'));

// --- el cuadro de reportes
const abrir = extraer(j2, 'abrirModalReportarMensaje');
t('el cuadro guarda el id del mensaje', abrir.includes('this._mensajeReportando = mensajeId'));
t('la vista previa entra con textContent (no innerHTML)', abrir.includes("getElementById('reportarPregunta').textContent") && !abrir.includes('innerHTML ='));
t('reportar usuario/publicación limpian el mensaje pendiente', (j2.match(/this\._mensajeReportando = null;/g) || []).length >= 3);
const env = extraer(j2, 'enviarReporte');
t('enviarReporte manda mensaje_id solo si hay mensaje', env.includes('if (this._mensajeReportando) datos.mensaje_id = this._mensajeReportando;'));
t('la página NO manda el texto del mensaje (lo copia Supabase)', !/mensaje_texto/.test(env));
t('reporte duplicado: aviso claro (23505)', env.includes("e.code === '23505'"));
t('el aviso de éxito distingue mensaje / usuario / publicación', env.includes('revisar este mensaje') && env.includes('revisar a este usuario') && env.includes('revisar esta publicación'));

// --- el SQL
t('columnas nuevas opcionales', /add column if not exists mensaje_id uuid references public\.mensajes\(id\) on delete set null/.test(ejecutable) && ejecutable.includes('mensaje_texto text') && ejecutable.includes('mensaje_imagen_url text'));
t('un solo reporte por persona y mensaje', /create unique index if not exists reportes_un_reporte_por_mensaje[\s\S]*?\(usuario_reporta_id, mensaje_id\)[\s\S]*?where mensaje_id is not null/.test(ejecutable));
t('el disparador es security definer y fija search_path', /completar_reporte_mensaje\(\)[\s\S]*?security definer[\s\S]*?set search_path = public/.test(ejecutable));
t('si no hay mensaje_id no toca nada (reportes viejos intactos)', /if new\.mensaje_id is null then\s*return new;/.test(ejecutable));
t('exige sesión', ejecutable.includes('auth.uid() is null'));
t('rechaza reportar el propio mensaje', ejecutable.includes('v_emisor = auth.uid()'));
t('exige ser parte de la conversación', /comprador_id = auth\.uid\(\) or c\.vendedor_id = auth\.uid\(\)/.test(ejecutable));
t('el autor y la copia los pone la base', ejecutable.includes('new.usuario_reportado_id := v_emisor') && ejecutable.includes('new.mensaje_texto        := v_texto'));
t('solo BEFORE INSERT', /before insert on public\.reportes/.test(ejecutable));
t('el SQL no borra datos', !/drop table|truncate|delete from/i.test(ejecutable));
t('hay bloque VOLVER ATRÁS completo', ['drop trigger', 'drop function', 'drop index', 'drop column'].every(x => sql.split('-- VOLVER ATRÁS')[1].includes(x)));

console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
process.exit(mal ? 1 : 0);
