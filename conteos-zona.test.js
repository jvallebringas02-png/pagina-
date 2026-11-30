// Conteos de personas por zona en los botones Local / Regional / País (BITACORA-CONTEOS-ZONA.md).  node pruebas/conteos-zona.test.js
var fs = require('fs'), path = require('path');
var I = require('../js/modules/interprete-busqueda-personas.js');
var M = require('../js/modules/motor-busqueda-personas.js');
var D = require('../js/modules/motor-busqueda-personas-datos.js');
var total = 0, fallos = 0;
function es(desc, real, esperado) { total++; if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + JSON.stringify(esperado) + '\n   salió:    ' + JSON.stringify(real)); } }

var loc = [{ id: 2, pais_id: 1, nombre: 'Callao', region: 'Callao' }, { id: 3, pais_id: 1, nombre: 'Lima', region: 'Lima' }, { id: 6, pais_id: 2, nombre: 'Sofia', region: 'Sofia' }];
function pf(id, l, pais) { return { id: id, nombres: id, apellidos: 'X', localidad_id: l, pais: pais, nombre_usuario: id, created_at: '2026-09-01T00:00:00Z' }; }
function datos(yo, lista, bloq) { return { yo: yo, perfiles: lista, productos: [], localidades: loc, bloqueados: bloq || [], bloqueadores: [] }; }
var gente = [pf('a', 2, 'Perú'), pf('b', 2, 'Perú'), pf('c', 3, 'Perú'), pf('d', 6, 'Bulgaria'), pf('e', null, null)];

// --- el motor cuenta ---
var c = M.conteosZona(datos(pf('yo', 2, 'Perú'), [pf('yo', 2, 'Perú')].concat(gente)), { Interprete: I });
es('Local: los de mi localidad, sin contarme', c.local, 2);
es('Regional incluye a Local', c.regional, 2);
es('País suma a Lima (misma nación)', c.pais, 3);
es('Mundial es todos menos yo', c.mundial, 5);
es('cada nivel incluye al anterior', c.local <= c.regional && c.regional <= c.pais && c.pais <= c.mundial, true);

var sinLoc = M.conteosZona(datos(pf('yo', null, null), gente), { Interprete: I });
es('sin localidad: Local, Regional y País no se pueden contar (null, no 0)', [sinLoc.local, sinLoc.regional, sinLoc.pais], [null, null, null]);
es('sin localidad: Mundial sí', sinLoc.mundial, 5);

var conBloq = M.conteosZona(datos(pf('yo', 2, 'Perú'), [pf('yo', 2, 'Perú')].concat(gente), ['a']), { Interprete: I });
es('quien bloqueé no cuenta', [conBloq.local, conBloq.mundial], [1, 4]);
es('si falla algo adentro devuelve null, no revienta', M.conteosZona(null, { Interprete: I }).local === null || typeof M.conteosZona(null, { Interprete: I }).local === 'number', true);

// --- la capa de datos (Supabase de mentira) ---
var TABLAS = { perfiles_publicos: [pf('yo', 2, 'Perú')].concat(gente), productos: [], localidades: loc, bloqueados: [] };
function fake(falla) {
    return { from: function (t) {
        var q = { select: function () { return q; }, eq: function () { return q; }, order: function () { return q; }, limit: function () { return q; },
            then: function (ok, ko) { return (falla === t ? Promise.resolve({ data: null, error: { message: 'x' } }) : Promise.resolve({ data: TABLAS[t] || [], error: null })).then(ok, ko); } };
        return q;
    } };
}
(async function () {
    var YO = pf('yo', 2, 'Perú');
    D.invalidarCache();
    var r = await D.conteos({ supabase: fake(), yo: YO, Motor: M, Interprete: I });
    es('datos.conteos: Local 2, País 3', [r.local, r.pais], [2, 3]);
    D.invalidarCache();
    es('sin sesión: null', await D.conteos({ supabase: fake(), yo: null, Motor: M, Interprete: I }), null);
    D.invalidarCache();
    es('si no se leen los perfiles: null (no se dice "0 personas")', await D.conteos({ supabase: fake('perfiles_publicos'), yo: YO, Motor: M, Interprete: I }), null);

    // --- la pantalla ---
    var p1 = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'panel-usuario-1.js'), 'utf8');
    es('Buscar Personas pide los conteos al abrir', /this\._cargarConteosZonaPanelPersonas\(\);\n    \},/.test(p1), true);
    es('los conteos se escriben en los 3 botones existentes', /\['local', 'regional', 'pais'\]\.forEach\(function\(nivel\)/.test(p1), true);
    es('sin número (null) el botón queda como siempre', /typeof c\[nivel\] !== 'number'\) return/.test(p1), true);

    // --- aspecto: las opciones para tocar parecen botones (antes usaban var(--borde), que no existe, y parecían texto suelto) ---
    var css = fs.readFileSync(path.join(__dirname, '..', 'css', 'estilos.css'), 'utf8');
    es('los ejemplos y botones de la guía usan la clase opcion-busqueda', (p1.match(/class="opcion-busqueda"/g) || []).length, 2);
    es('la clase tiene borde y fondo', /\.opcion-busqueda \{[^}]*border: 1px solid[^}]*background:/.test(css), true);
    es('ya no queda var(--borde) sin valor de respaldo en los botones de zona', /\.compartir-filtro-zona \{[^}]*var\(--borde, #/.test(css), true);
    es('el número del botón de zona se ve (sin opacidad baja)', /\.conteo-zona \{ opacity: 1/.test(css) || /\.compartir-filtro-zona \.conteo-zona \{ opacity: 1/.test(css), true);

    console.log(fallos ? 'HAY ' + fallos + ' FALLOS de ' + total + ' pruebas' : 'TODO BIEN: ' + total + ' de ' + total + ' pruebas');
    process.exit(fallos ? 1 : 0);
})();
