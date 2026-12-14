// Prueba: el botón "Mensaje" del perfil usa la misma función que el resto. Ejecutar: node pruebas/mensajes-perfil-chat.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const j2 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-2.js'), 'utf8');
const j3 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }
const i = j2.indexOf('iniciarChatDesdePerfil: async function'), f = j2.indexOf('cambiarPestanaPerfil: function', i);
const cuerpo = j2.slice(i, f);
t('existe la función', i > -1 && f > i);
t('delega en iniciarConversacionDirecta', /this\.iniciarConversacionDirecta\(usuarioId\)/.test(cuerpo));
t('ya no inserta conversaciones por su cuenta', !/insert\(/.test(cuerpo));
t('ya no esconde el error con el aviso genérico', !cuerpo.includes('No se pudo iniciar el chat.'));
t('la función compartida existe y filtra por producto_id null', /iniciarConversacionDirecta: async function[\s\S]{0,700}is\('producto_id', null\)/.test(j3));
t('la función compartida pone estado activo y revisa bloqueos', /iniciarConversacionDirecta[\s\S]{0,1600}estado: 'activo'/.test(j3) && /iniciarConversacionDirecta[\s\S]{0,1200}bloqueadosYo/.test(j3));
t('la función compartida muestra el motivo real', /Error al iniciar la conversación: ' \+ detalle/.test(j3));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN: ' + ok + ' de ' + ok + ' pruebas');
process.exit(mal ? 1 : 0);
