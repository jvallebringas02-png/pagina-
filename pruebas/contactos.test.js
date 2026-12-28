// Prueba de los medios de contacto (js/modules/contactos.js). Se corre con: node pruebas/contactos.test.js
var fs = require('fs'), path = require('path'), vm = require('vm');
var fuente = fs.readFileSync(path.join(__dirname, '..', 'js/modules/contactos.js'), 'utf8');
var fallos = 0, total = 0;
function es(n, real, esperado) { total++; if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLA: ' + n + '\n  real: ' + JSON.stringify(real) + '\n  esperado: ' + JSON.stringify(esperado)); } }

var els = {}, llamadas = [];
var ctx = {
    console: console,
    document: { getElementById: function (id) { return els[id] || null; } },
    supabase: {},
    PanelUsuario: {
        abrirModalConfiguracion: function () {}, abrirModalPublicar: function () {},
        mostrarVistaPreviaPublicacion: function () { llamadas.push('continuar'); return 'seguido'; }
    }
};
vm.createContext(ctx);
vm.runInContext(fuente + '\n;this.CP = ContactosPagina;', ctx);
var CP = ctx.CP;

function valido(tipo, texto) { var d = CP.definicion(tipo); return CP.validar(d, CP.normalizar(d, texto)); }
// Las mismas reglas que la base (función medios_validos)
es('whatsapp con espacios y guiones', CP.normalizar(CP.definicion('whatsapp'), '+51 987-654 321'), '+51987654321');
es('whatsapp con letras', valido('whatsapp', '98765abc4321'), false);
es('teléfono corto', valido('telefono', '12345'), false);
es('telegram con @', valido('telegram', '@mi_usuario'), true);
es('telegram corto', valido('telegram', 'abc'), false);
es('facebook con enlace', valido('facebook', 'https://facebook.com/mi.tienda'), false);
es('instagram usuario', valido('instagram', 'tienda.ropa_2'), true);
es('tiktok de 1 letra', valido('tiktok', 'a'), false);
es('correo normal', valido('correo', 'a@b.com'), true);
es('correo con dominio de 1 letra (la base lo rechaza)', valido('correo', 'a@b.c'), false);
es('correo con ñ (la base lo rechaza)', valido('correo', 'ñandu@x.com'), false);
es('correo con espacio', valido('correo', 'a b@c.com'), false);
es('correo muy largo', valido('correo', new Array(130).join('a') + '@b.com'), false);
es('máximo 5', CP.MAX, 5);
es('mismos tipos que la base', CP.TIPOS.map(function (t) { return t.tipo; }).sort(), ['correo', 'facebook', 'instagram', 'telefono', 'telegram', 'tiktok', 'whatsapp']);

// "Continuar" en Publicar
function probarContinuar(nombre, cuerpoDisplay, guardarOk, esperado) {
    return new Promise(function (resolve) {
        llamadas = [];
        els = cuerpoDisplay === null ? {} : { contacto_cuerpo_pub: { style: { display: cuerpoDisplay } } };
        var guardados = 0;
        CP.guardar = function () { guardados++; return Promise.resolve(guardarOk); };
        // se vuelve a cargar el enganche con el guardar de prueba
        var r = ctx.PanelUsuario.mostrarVistaPreviaPublicacion();
        Promise.resolve(r).then(function () {
            es(nombre + ' → guardó', guardados, esperado.guardados);
            es(nombre + ' → siguió a la vista previa', llamadas.length, esperado.sigue);
            resolve();
        });
    });
}
(async function () {
    await probarContinuar('selector cerrado', 'none', true, { guardados: 0, sigue: 1 });
    await probarContinuar('sin selector', null, true, { guardados: 0, sigue: 1 });
    await probarContinuar('selector abierto y bien', 'block', true, { guardados: 1, sigue: 1 });
    await probarContinuar('selector abierto y con error', 'block', false, { guardados: 1, sigue: 0 });
    var base = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    es('Continuar llama a mostrarVistaPreviaPublicacion', base.indexOf('onclick="PanelUsuario.mostrarVistaPreviaPublicacion()"') > 0, true);
    if (fallos) { console.log(fallos + ' de ' + total + ' fallaron'); process.exit(1); }
    console.log('TODO BIEN (' + total + ' pruebas)');
})();
