// Las frases de "no encontré" usan solo el valor ("con el nombre Zoila"), no la etiqueta ("con Nombre: Zoila"), en los 15 idiomas.
// Y las categorías de las sugerencias se traducen.   node pruebas/frases-no-encontre.test.js
var I = require('../js/modules/interprete-busqueda-personas.js');
var M = require('../js/modules/motor-busqueda-personas.js');
var T = require('../js/i18n-buscar-personas.js');
var fallos = 0, total = 0;
function es(desc, real, esperado) { total++; if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + JSON.stringify(esperado) + '\n   salió:    ' + JSON.stringify(real)); } }
function p(id, n, a, u, loc) { return { id: id, nombres: n, apellidos: a, localidad_id: loc || null, categoria: 'General', pais: null, nombre_usuario: u, created_at: '2026-09-01T10:00:00Z', foto_perfil: null }; }
var datos = { yo: p('u-yo', 'Yo', 'Mismo', 'yomismo'), perfiles: [p('u-yo', 'Yo', 'Mismo', 'yomismo'), p('u-ana', 'Ana', 'Torres', 'anat'), p('u-juan', 'Juan', 'Pérez', 'jperez')], productos: [], localidades: [], bloqueados: [], bloqueadores: [] };
var D = T.I18N_BUSCAR_PERSONAS, IDIOMAS = Object.keys(D);
var rell = function (tpl, vars) { return tpl.replace(/\{(x|y)\}/g, function (m, k) { return vars[k]; }); };
es('hay 15 idiomas', IDIOMAS.length, 15);
IDIOMAS.forEach(function (L) {
    var d = D[L], b = function (t) { return M.buscar(t, datos, { Interprete: I, idioma: L }); };
    es('[' + L + '] tiene las 3 claves de fragmento con {x}', ['fragNombre', 'fragUsuario', 'fragIniciales'].every(function (k) { return typeof d[k] === 'string' && d[k].indexOf('{x}') !== -1; }), true);
    if (L !== 'es') es('[' + L + '] los fragmentos están traducidos', ['fragNombre', 'fragUsuario', 'fragIniciales'].every(function (k) { return d[k] !== D.es[k]; }), true);
    var nombre = b('Zoila').mensaje, usuario = b('@zzz').mensaje, inic = b('usuarios con iniciales Z Q').mensaje;
    es('[' + L + '] nombre inexistente: "no encontré" con el nombre suelto', nombre, rell(d.noConNadie, { x: rell(d.fragNombre, { x: 'Zoila' }) }));
    es('[' + L + '] usuario inexistente', usuario, rell(d.noConNadie, { x: rell(d.fragUsuario, { x: '@zzz' }) }));
    es('[' + L + '] iniciales inexistentes', inic, rell(d.noConNadie, { x: rell(d.fragIniciales, { x: 'Z Q' }) }));
    es('[' + L + '] el mensaje ya no lleva la etiqueta ("' + rell(d.nombreEt, { x: 'Zoila' }) + '")', nombre.indexOf(rell(d.nombreEt, { x: 'Zoila' })) === -1, true);
});
// las sugerencias: la categoría se traduce con la función que le pasa la página; sin ella queda el nombre original
var datosS = { yo: datos.yo, perfiles: datos.perfiles, localidades: [], bloqueados: [], bloqueadores: [], productos: [
    { id: 1, usuario_id: 'u-ana', titulo: 'Sofá', descripcion: '', categoria: 'Hogar', modalidad: 'venta', precio: 100, ciudad: null, pais: null, estado: 'aprobado', created_at: '2026-10-01T00:00:00Z' },
    { id: 2, usuario_id: 'u-juan', titulo: 'Camisa', descripcion: '', categoria: 'Ropa', modalidad: 'venta', precio: 20, ciudad: null, pais: null, estado: 'aprobado', created_at: '2026-10-02T00:00:00Z' }] };
var trad = function (c) { return ({ Hogar: 'Home', Ropa: 'Clothing' })[c] || c; };
var conTrad = M.sugerencias(datosS, { Interprete: I, idioma: 'en', traducirCategoria: trad }).map(function (s) { return s.etiqueta; });
var sinTrad = M.sugerencias(datosS, { Interprete: I, idioma: 'en' }).map(function (s) { return s.etiqueta; });
es('sugerencias con traducción: "Home" y "Clothing"', [conTrad.indexOf('Home') !== -1, conTrad.indexOf('Clothing') !== -1, conTrad.indexOf('Hogar') !== -1], [true, true, false]);
es('sugerencias sin traducción: queda el nombre original', [sinTrad.indexOf('Hogar') !== -1, sinTrad.indexOf('Ropa') !== -1], [true, true]);
var texto = M.sugerencias(datosS, { Interprete: I, idioma: 'en', traducirCategoria: trad }).filter(function (s) { return s.etiqueta === 'Home'; })[0];
es('al tocar la sugerencia se busca con el nombre original ("Hogar"), no el traducido', texto && texto.texto, 'Hogar');
es('si la función de traducción falla, no se rompe', M.sugerencias(datosS, { Interprete: I, traducirCategoria: function () { throw new Error('x'); } }).length > 0, true);
console.log(fallos ? ('HAY ' + fallos + ' FALLOS de ' + total + ' pruebas') : ('TODO BIEN: ' + total + ' de ' + total + ' pruebas'));
process.exit(fallos ? 1 : 0);
