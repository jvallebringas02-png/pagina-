// Pruebas: privacidad de mensajes (aviso claro en la página + el SQL tiene las reglas). Ejecutar: node pruebas/mensajes-privacidad.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const j3 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const sql = fs.readFileSync(path.join(raiz, 'sql/privacidad-mensajes.sql'), 'utf8');
const ejecutable = sql.split('-- VOLVER ATRÁS')[0];
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// --- _esRechazoPrivacidad: se extrae del archivo y se prueba solo
const i = j3.indexOf('_esRechazoPrivacidad: function');
const f = j3.indexOf('},', i) + 2;
const fn = eval('({' + j3.slice(i, f).replace(/,\s*$/, '') + '})')._esRechazoPrivacidad;
t('código 42501 es rechazo', fn({ code: '42501', message: 'x' }) === true);
t('mensaje "row-level security" es rechazo', fn({ message: 'new row violates row-level security policy for table "conversaciones"' }) === true);
t('otro error NO es rechazo', fn({ code: '23514', message: 'violates check constraint' }) === false);
t('null / vacío NO es rechazo', fn(null) === false && fn({}) === false);

// --- la página usa el aviso claro y no revela quién bloqueó
t('iniciarConversacionDirecta avisa "no recibe mensajes nuevos de ti"', /_esRechazoPrivacidad\(e\)\) \{ this\.mostrarToast\('Esta persona no recibe mensajes nuevos de ti\.'\)/.test(j3));
t('el aviso no dice "bloque" (no revela quién bloqueó a quién)', !/Esta persona no recibe mensajes nuevos de ti\.[^\n]*bloque/i.test(j3));
t('compartir: salta a quien no recibe y sigue', /_esRechazoPrivacidad\(errConv\)\) \{ omitidos\+\+; continue; \}/.test(j3));
t('compartir: un solo aviso con enviados y omitidos', j3.includes("[textoEnviados, textoOmitidos].filter(Boolean).join(' · ')"));

// --- el SQL (parte ejecutable)
t('función puede_escribirle security definer', /create or replace function public\.puede_escribirle[\s\S]*?security definer/.test(ejecutable));
t('puede_escribirle fija search_path', /puede_escribirle[\s\S]*?set search_path = public/.test(ejecutable));
t('mira bloqueos en los dos sentidos', /bloqueador_id = auth\.uid\(\) and b\.bloqueado_id = p_otro[\s\S]*?bloqueador_id = p_otro and b\.bloqueado_id = auth\.uid\(\)/.test(ejecutable));
t('"solo_seguidos": exige que el DESTINATARIO siga al que escribe', /seguidor_id = p_otro and s\.seguido_id = auth\.uid\(\)/.test(ejecutable));
t('no se puede escribir a uno mismo', /p_otro = auth\.uid\(\)/.test(ejecutable) && /vendedor_id <> auth\.uid\(\)/.test(ejecutable));
t('INSERT de conversaciones exige comprador = yo y puede_escribirle', /create policy "Usuarios crean conversaciones"[\s\S]*?comprador_id = auth\.uid\(\)[\s\S]*?puede_escribirle\(vendedor_id\)/.test(ejecutable));
t('UPDATE de mensajes exige que siga en una conversación propia', /create policy "Emisor edita sus mensajes"[\s\S]*?with check \([\s\S]*?conversacion_id in/.test(ejecutable));
t('no se da permiso a anónimos (revoke from public + grant authenticated)', /revoke all on function public\.puede_escribirle\(uuid\) from public;\s*grant execute on function public\.puede_escribirle\(uuid\) to authenticated;/.test(ejecutable));
t('parte 3: bloqueo también corta chats existentes', ejecutable.includes('conversacion_sin_bloqueo(conversacion_id)'));
t('hay bloque VOLVER ATRÁS para cada parte', ['PARTE 1', 'PARTE 2', 'PARTE 3', 'PARTE 4'].every(p => sql.split('-- VOLVER ATRÁS')[1].includes('Deshacer ' + p)));
t('el SQL no borra tablas ni datos', !/drop table|truncate|delete from/i.test(ejecutable));

console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
process.exit(mal ? 1 : 0);
