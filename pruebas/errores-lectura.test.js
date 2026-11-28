// Cuando no se pueden leer los datos de Supabase: el aviso sale en el idioma de la página, y no se dice "no encontré a nadie".
// También: la etiqueta "Usuarios bloqueados" del menú existe en todos los idiomas.   node pruebas/errores-lectura.test.js
var fs = require('fs'), path = require('path');
var I = require('../js/modules/interprete-busqueda-personas.js');
var M = require('../js/modules/motor-busqueda-personas.js');
var D = require('../js/modules/motor-busqueda-personas-datos.js');
var T = require('../js/i18n-buscar-personas.js');
var fallos = 0, total = 0;
function es(desc, real, esperado) { total++; if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + JSON.stringify(esperado) + '\n   salió:    ' + JSON.stringify(real)); } }
var YO = { id: 'u-yo', nombres: 'Yo', apellidos: 'Mismo', localidad_id: 2, pais: 'Perú' };
var TABLAS = { perfiles_publicos: [{ id: 'u-yo', nombres: 'Yo', apellidos: 'Mismo', localidad_id: 2, pais: 'Perú', nombre_usuario: 'yomismo', created_at: '2026-08-01T00:00:00Z' }, { id: 'u-maria', nombres: 'María', apellidos: 'Torres', localidad_id: 2, pais: 'Perú', nombre_usuario: 'mtorres', created_at: '2026-09-10T00:00:00Z' }], productos: [], localidades: [{ id: 2, pais_id: 1, nombre: 'Callao', region: 'Callao' }], bloqueados: [] };
function fake(caen) { return { from: function (t) { var f = TABLAS[t] || []; var q = { select: function () { return q; }, eq: function () { return q; }, order: function () { return q; }, limit: function () { return q; }, then: function (ok, ko) { return (caen.indexOf(t) !== -1 ? Promise.resolve({ data: null, error: { message: 'x' } }) : Promise.resolve({ data: f, error: null })).then(ok, ko); } }; return q; }, rpc: undefined }; }
var buscar = function (texto, caen, idioma) { D.invalidarCache(); return D.buscar(texto, { supabase: fake(caen), yo: YO, Motor: M, Interprete: I, idioma: idioma }); };
var TODAS = ['perfiles_publicos', 'productos', 'localidades', 'bloqueados'];
console.warn = function () {}; // el módulo deja el detalle en la consola; aquí no hace falta verlo

(async function () {
    var IDIOMAS = Object.keys(T.I18N_BUSCAR_PERSONAS);
    es('hay 15 idiomas', IDIOMAS.length, 15);
    var ES = T.I18N_BUSCAR_PERSONAS.es;
    IDIOMAS.forEach(function (L) {
        var d = T.I18N_BUSCAR_PERSONAS[L];
        es('[' + L + '] tiene las dos claves de lectura con texto', [typeof d.errorLectura === 'string' && d.errorLectura.length > 15, typeof d.errorLecturaParcial === 'string' && d.errorLecturaParcial.length > 15], [true, true]);
        if (L !== 'es') es('[' + L + '] los textos están traducidos (no son los del español)', [d.errorLectura !== ES.errorLectura, d.errorLecturaParcial !== ES.errorLecturaParcial], [true, true]);
    });
    for (var L of IDIOMAS) {
        var d = T.I18N_BUSCAR_PERSONAS[L];
        var tot = await buscar('maria', TODAS, L);
        es('[' + L + '] sin datos: el mensaje es el de "no pude cargar" en su idioma', tot.mensaje, d.errorLectura);
        es('[' + L + '] sin datos: no dice "no encontré a nadie", no ofrece sugerencias y marca requiere=datos', [tot.requiere, (tot.alternativas || []).length, tot.mensaje === d.noConNadie], ['datos', 0, false]);
        var parc = await buscar('quien vende piano', ['productos'], L);
        es('[' + L + '] falla solo una tabla secundaria: el aviso está traducido y no lista tablas', [(parc.avisos || []).indexOf(d.errorLecturaParcial) !== -1, /productos/.test(JSON.stringify(parc.avisos))], [true, false]);
    }
    var soloPerfiles = await buscar('maria', ['perfiles_publicos'], 'en');
    es('falla solo "perfiles": cuenta como fallo total', [soloPerfiles.requiere, soloPerfiles.mensaje], ['datos', T.I18N_BUSCAR_PERSONAS.en.errorLectura]);
    var raro = await buscar('maria', TODAS, 'xx');
    es('idioma desconocido: cae al español (nunca la clave suelta)', raro.mensaje, ES.errorLectura);
    var bien = await buscar('maria', [], 'en');
    es('sin fallos: encuentra a María y no hay aviso de lectura', [bien.personas.map(function (p) { return p.id; }), bien.requiere || null, (bien.avisos || []).length], [['u-maria'], null, 0]);
    var inexistente = await buscar('Zoila', [], 'en');
    es('sin fallos y nombre inexistente: sigue diciendo "no encontré" (no el error de lectura)', [inexistente.personas.length, inexistente.requiere || null, inexistente.mensaje !== T.I18N_BUSCAR_PERSONAS.en.errorLectura], [0, null, true]);

    // ---- Menú "Usuarios bloqueados" (js/i18n.js) ----
    var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
    var lineas = src.split('\n').filter(function (l) { return l.indexOf('menu_inicio:') !== -1 && l.indexOf('mapaMenu') === -1; });
    es('i18n.js: 17 idiomas en el menú', lineas.length, 17);
    var etiquetas = lineas.map(function (l) { var m = /menu_bloqueados:\s*"([^"]+)"/.exec(l); return m && m[1]; });
    es('i18n.js: todos tienen "menu_bloqueados" con texto', etiquetas.every(function (x) { return !!x; }), true);
    var distintos = etiquetas.slice(0, 15).filter(function (x, i) { return i === 0 || x !== etiquetas[0]; }).length;
    es('i18n.js: los 14 idiomas distintos del español tienen su propio texto', distintos, 15);
    es('i18n.js: el mapa del menú incluye menuTextBloqueados', src.indexOf("menuTextBloqueados: 'menu_bloqueados'") !== -1, true);
    es('index.html: el botón tiene el id menuTextBloqueados', fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').indexOf('id="menuTextBloqueados"') !== -1, true);

    console.log(fallos ? ('HAY ' + fallos + ' FALLOS de ' + total + ' pruebas') : ('TODO BIEN: ' + total + ' de ' + total + ' pruebas'));
    process.exit(fallos ? 1 : 0);
})().catch(function (e) { console.log('ERROR EN LA PRUEBA:', e && e.stack || e); process.exit(1); });
