// Pruebas de la lista de chats estilo Messenger. Ejecutar: node pruebas/mensajes-estilo-messenger.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'css/estilos.css'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// tiempoCorto: se extrae del archivo y se prueba solo
const ini = js.indexOf('tiempoCorto: function');
const fin = js.indexOf('// Devuelve los IDs de los elementos', ini);
const tiempoCorto = eval('({' + js.slice(ini, fin).trim().replace(/,\s*$/, '') + '})').tiempoCorto;
const ahora = '2026-12-02T20:00:00Z';
const antes = ms => new Date(new Date(ahora).getTime() - ms).toISOString();
t('ahora', tiempoCorto(antes(10 * 1000), ahora) === 'ahora');
t('5 min', tiempoCorto(antes(5 * 60000), ahora) === '5 min');
t('3 h', tiempoCorto(antes(3 * 3600000), ahora) === '3 h');
t('ayer', tiempoCorto(antes(30 * 3600000), ahora) === 'ayer');
t('3 d', tiempoCorto(antes(3 * 86400000), ahora) === '3 d');
t('fecha vieja', /^\d{1,2}\/\d{1,2}$/.test(tiempoCorto(antes(20 * 86400000), ahora)));
t('vacío', tiempoCorto('', ahora) === '' && tiempoCorto('basura', ahora) === '');

t('buscador en lista', js.includes("textoMensajeBuscador('buscarEnMensajes')") && js.includes('filtrarConversaciones'));
t('pestañas', js.includes('Todos') && js.includes('No leídos'));
t('punto no leído', js.includes('conv-punto') && js.includes('conv-sin-leer'));
t('"Tú:" en el último mensaje', js.includes("textoMensajeBuscador('tu')"));
t('producto sigue mostrándose', js.includes('tituloProd'));
t('busca sin tildes', js.includes('normalizarBusquedaChat'));
t('enlace Ver todo', html.includes('Ver todo en Mensajes') && html.includes('floating-chat-window-footer'));
t('css buscador/pestañas/hora', ['.conv-buscador', '.conv-tab.activo', '.conv-hora', '.conv-punto', '.floating-chat-window-footer'].every(c => css.includes(c)));
t('Ver todo se oculta con chat abierto', css.includes('.floating-chat-window:has(.messenger-layout.chat-activo) .floating-chat-window-footer'));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
process.exit(mal ? 1 : 0);
