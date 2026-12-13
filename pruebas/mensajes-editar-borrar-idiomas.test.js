// Pruebas de editar/borrar mensajes en todos los idiomas. Ejecutar: node pruebas/mensajes-editar-borrar-idiomas.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'css/estilos.css'), 'utf8');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const src = fs.readFileSync(path.join(raiz, 'js/i18n-mensajes-acciones.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

let idioma = 'es';
const ctx = { obtenerIdiomaPreferido: () => idioma };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.D = I18N_MENSAJES_ACCIONES; this.f = textoMensajeAccion;', ctx);
const D = ctx.D, f = ctx.f;
const IDIOMAS = ['es','en','bg','fr','pt','de','it','ru','zh','ja','qu','ay','ko','ar','hi','nl','tr'];
const CLAVES = ['editarTitulo','guardar','cancelar','borrarPregunta','borrarSi','editado','eliminado','errEditar','errEliminar'];
for (const l of IDIOMAS) {
  t(l + ' existe', !!D[l]);
  for (const c of CLAVES) t(l + '.' + c + ' no vacío', !!(D[l] && typeof D[l][c] === 'string' && D[l][c].trim()));
}
t('solo idiomas soportados', Object.keys(D).every(l => IDIOMAS.includes(l)));
for (const l of IDIOMAS.filter(l => !['es','qu','ay'].includes(l))) t(l + ' distinto del español', D[l].borrarPregunta !== D.es.borrarPregunta);
t('qu y ay caen a español', D.qu.borrarPregunta === D.es.borrarPregunta && D.ay.guardar === D.es.guardar);
idioma = 'ja'; t('textoMensajeAccion sigue el idioma', f('guardar') === D.ja.guardar);
idioma = 'xx'; t('idioma raro cae a español', f('guardar') === D.es.guardar);
t('clave inexistente no rompe', f('noExiste') === '');

t('index carga el diccionario antes de panel-usuario-3', html.indexOf('i18n-mensajes-acciones.js') > -1 && html.indexOf('i18n-mensajes-acciones.js') < html.indexOf('panel-usuario-3.js'));
const trozo = js.slice(js.indexOf('_cajaMensaje:'), js.indexOf('NOMBRES_IDIOMAS:'));
t('ya no usa prompt ni confirm en editar/borrar', !/\bprompt\(|\bconfirm\(/.test(trozo));
t('sin textos fijos en español', !/No se pudo editar el mensaje|No se pudo eliminar el mensaje|¿Eliminar este mensaje|Editar mensaje:/.test(trozo));
t('burbuja usa el diccionario', js.includes("textoMensajeAccion('eliminado')") && js.includes("textoMensajeAccion('editado')"));
t('ya no queda "(editado)" ni "Mensaje eliminado" fijos', !js.includes('>(editado)<') && !js.includes('🚫 Mensaje eliminado'));
t('cajas sin innerHTML', !/_cajaMensaje:[\s\S]*?NOMBRES_IDIOMAS/.test(js) || !/innerHTML/.test(js.slice(js.indexOf('_cajaMensaje:'), js.indexOf('editarMensajeChat:'))));
t('editar actualiza texto_traducido', /editarMensajeChat[\s\S]{0,2500}update\(\{ texto_original: nuevoTexto, texto_traducido: textoTraducido, editado: true \}\)/.test(js));
t('editar re-traduce al idioma de destino', /editarMensajeChat[\s\S]{0,2000}traducirTextoIA\(nuevoTexto, idiomaDestino\)/.test(js));
t('editar actualiza copia local', js.includes('msg.texto_traducido = textoTraducido;'));
t('Esc y clic fuera cancelan', js.includes("e.key === 'Escape'") && js.includes('e.target === fondo'));
t('css de las cajas', ['.caja-msg-fondo', '.caja-msg', '.caja-msg-campo', '.caja-msg-btn-peligro'].every(c => css.includes(c)));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN: ' + ok + ' de ' + ok + ' pruebas');
process.exit(mal ? 1 : 0);
