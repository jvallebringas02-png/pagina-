// Pruebas del parche chico del buscador de Mensajes (idiomas, botón a Buscar Personas, globito en 0).
// Ejecutar: node pruebas/mensajes-buscador-idiomas.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const src = fs.readFileSync(path.join(raiz, 'js/i18n-mensajes-buscador.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

let idioma = 'es';
const ctx = { obtenerIdiomaPreferido: () => idioma };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.D = I18N_MENSAJES_BUSCADOR; this.f = textoMensajeBuscador;', ctx);
const D = ctx.D, f = ctx.f;
const IDIOMAS = ['es','en','bg','fr','pt','de','it','ru','zh','ja','qu','ay','ko','ar','hi','nl','tr'];
const CLAVES = ['buscarEnMensajes','todos','noLeidos','sinMensajes','tu','sinFiltro','otrasPersonas','verMas','noEncontre','buscarComo','sinChatsCon','ahora','ayer','dia'];
const CON_X = ['noEncontre','buscarComo','sinChatsCon'];
for (const l of IDIOMAS) {
  t(l + ' existe', !!D[l]);
  for (const c of CLAVES) t(l + '.' + c + ' no vacío', !!(D[l] && typeof D[l][c] === 'string' && D[l][c].length));
  for (const c of CON_X) t(l + '.' + c + ' lleva {x}', !!(D[l] && D[l][c] && D[l][c].includes('{x}')));
}
t('solo idiomas soportados', Object.keys(D).every(l => IDIOMAS.includes(l)));
for (const l of IDIOMAS.filter(l => !['es','qu','ay'].includes(l))) t(l + ' distinto del español', D[l].todos !== D.es.todos || D[l].noLeidos !== D.es.noLeidos);
t('qu y ay caen a español', D.qu.verMas === D.es.verMas && D.ay.ahora === D.es.ahora);
idioma = 'en'; t('reemplaza {x}', f('buscarComo', 'Mario') === 'Search “Mario” in Find People');
t('{x} repetido o con $ no rompe', f('buscarComo', '$&$1') === 'Search “$&$1” in Find People');
idioma = 'xx'; t('idioma raro cae a español', f('todos') === 'Todos');
t('clave inexistente no rompe', f('noExiste') === '');

t('index carga el diccionario antes de panel-usuario-3', html.indexOf('i18n-mensajes-buscador.js') > -1 && html.indexOf('i18n-mensajes-buscador.js') < html.indexOf('panel-usuario-3.js'));
t('globito del menú empieza oculto', /id="mensajesBadge" style="display:none;"/.test(html));
t('globito se esconde en 0', js.includes("if (elId === 'mensajesBadge') el.style.display = total > 0 ? '' : 'none';"));
t('sin textos fijos en la lista', !js.includes("'Sin mensajes aún'") && !js.includes("'Tú: '") && !js.includes('>No hay chats con ese filtro.<') && !js.includes('placeholder="Buscar en mensajes"'));
t('pestañas traducidas', js.includes("textoMensajeBuscador('todos')") && js.includes("textoMensajeBuscador('noLeidos')"));
t('textos del usuario escapados', js.includes("self.escHtml(textoMensajeBuscador('buscarComo', q))") && js.includes("self.escHtml(textoMensajeBuscador('noEncontre', q))") && js.includes("self.escHtml(textoMensajeBuscador('sinChatsCon', q))"));
t('botón a Buscar Personas también cuando hay chats', /chatsVisibles \?\s*'<div class="conv-otras-guia">' \+ botonVerMas/.test(js));
t('aviso "no tienes chats con" cuando solo hay personas', js.includes("var avisoSinChats = chatsVisibles ? ''"));

// tiempoCorto se extrae del archivo y se prueba con y sin diccionario
const ini = js.indexOf('tiempoCorto: function'), fin = js.indexOf('// Devuelve los IDs de los elementos', ini);
const cuerpo = js.slice(ini, fin).trim().replace(/,\s*$/, '');
function crear(idiomaActual, conDic) {
  const c = { Date, isNaN, Math, Number, String };
  if (conDic) { vm.createContext(c); }
  const base = conDic ? { obtenerIdiomaPreferido: () => idiomaActual } : {};
  const ctx2 = vm.createContext(Object.assign(base, { Date, isNaN, Math }));
  if (conDic) vm.runInContext(src, ctx2);
  return vm.runInContext('({' + cuerpo + '})', ctx2).tiempoCorto;
}
const ahora = Date.parse('2026-12-13T12:00:00Z'), antes = ms => new Date(ahora - ms).toISOString();
let tc = crear('es', false);
t('sin diccionario: ahora/ayer/d en español', tc(antes(10000), ahora) === 'ahora' && tc(antes(30 * 3600000), ahora) === 'ayer' && tc(antes(3 * 86400000), ahora) === '3 d');
tc = crear('en', true);
t('en: now / yesterday', tc(antes(10000), ahora) === 'now' && tc(antes(30 * 3600000), ahora) === 'yesterday');
t('en: 5 min y 3 h iguales', tc(antes(5 * 60000), ahora) === '5 min' && tc(antes(3 * 3600000), ahora) === '3 h');
tc = crear('fr', true); t('fr: 3 j', tc(antes(3 * 86400000), ahora) === '3 j');
tc = crear('ja', true); t('ja: たった今 y 昨日', tc(antes(10000), ahora) === 'たった今' && tc(antes(30 * 3600000), ahora) === '昨日');
tc = crear('es', true); t('es: fecha vieja día/mes', /^\d{1,2}\/\d{1,2}$/.test(tc(antes(20 * 86400000), ahora)));
tc = crear('qu', true); t('qu: fecha vieja día/mes', /^\d{1,2}\/\d{1,2}$/.test(tc(antes(20 * 86400000), ahora)));
tc = crear('de', true); t('de: fecha vieja con número', /\d/.test(tc(antes(20 * 86400000), ahora)));
tc = crear('es', true); t('vacío y basura', tc('', ahora) === '' && tc('basura', ahora) === '');
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN: ' + ok + ' de ' + ok + ' pruebas');
process.exit(mal ? 1 : 0);
