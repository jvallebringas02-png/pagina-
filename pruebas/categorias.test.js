// Categorías al publicar y al buscar (BITACORA-IDIOMAS-Y-CATEGORIAS.md). Una sola función decide: BuscadorMotor.categoriaDeTexto.
var fs = require('fs'), path = require('path');
var B = require('../js/modules/buscador.js');
var total = 0, fallos = 0;
function es(desc, real, esperado) {
    total++;
    var a = JSON.stringify(real), b = JSON.stringify(esperado);
    if (a !== b) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + b + '\n   salió:    ' + a); }
}
function c(t) { return B.categoriaDeTexto(t); }

// --- español: tildes, plurales, palabra completa ---
es('cámara con tilde', c('Cámara Canon'), 'Tecnología');
es('teléfono con tilde', c('Teléfono Samsung'), 'Tecnología');
es('plural: televisores', c('televisores LG'), 'Tecnología');
es('plural: zapatos', c('Zapatos para correr'), 'Ropa');
es('plural: uvas', c('uvas frescas'), 'Agro');
es('"autor" NO es "auto"', c('Autor famoso'), null);
es('"automóvil" se reconoce por su propia palabra', c('Automóvil 2015'), 'Vehículos');
es('"autobús" se reconoce', c('autobús escolar'), 'Vehículos');
es('"pasado" no es nada', c('Mapa de Europa'), null);
es('sin categoría: piano', c('Piano de cola'), null);
es('frase de dos palabras: texto escolar', c('Texto escolar 3ro'), 'Libros');
es('vacío', c(''), null);
// --- gana la primera palabra del título ---
es('"mesa para laptop" es Hogar', c('Mesa para laptop'), 'Hogar');
es('"funda de laptop para mesa" es Tecnología', c('Funda de laptop para mesa'), 'Tecnología');
// --- inglés ---
es('en: phone', c('Used phone'), 'Tecnología');
es('en: sneakers', c('Nike sneakers'), 'Ropa');
es('en: bicycle', c('Mountain bicycle'), 'Deportes');
es('en: potatoes', c('Fresh potatoes'), 'Agro');
es('en: plumber', c('Plumber available'), 'Servicios');
es('en: books', c('Old books'), 'Libros');
es('en: car', c('Toyota car 2012'), 'Vehículos');
// --- vocabulario nuevo ---
es('Agro: maíz', c('Maíz morado'), 'Agro');
es('Servicios: clases de inglés', c('Clases de inglés'), 'Servicios');
es('Hogar: colchón', c('Colchón de dos plazas'), 'Hogar');
es('Deportes: mancuernas', c('Mancuernas 10kg'), 'Deportes');

// --- publicar y buscar dan la MISMA respuesta ---
es('resolverCategoriaDesdeTexto es la misma función', B.resolverCategoriaDesdeTexto('Cámara Canon'), c('Cámara Canon'));

// --- el selector de index.html y la lista del buscador no se pueden separar ---
var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
var sel = /<select id="pubCategoria"[\s\S]*?<\/select>/.exec(html)[0];
var opciones = []; sel.replace(/<option value="([^"]*)"/g, function (m, v) { opciones.push(v); });
es('el selector empieza con "Elige una categoría" sin valor', opciones[0], '');
var conValor = opciones.filter(Boolean);
Object.keys(B.MAPA_CATEGORIAS).forEach(function (cat) {
    es('el selector tiene la categoría "' + cat + '" del buscador', conValor.indexOf(cat) !== -1, true);
});
conValor.forEach(function (v) {
    es('la opción "' + v + '" del selector existe en el buscador (o es "Otros")', v === 'Otros' || !!B.MAPA_CATEGORIAS[v], true);
});
// --- la categoría ya no se pone sola; se exige elegirla ---
var p3 = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'panel-usuario-3.js'), 'utf8');
es('publicar exige categoría', /if \(!categoria\) \{ mostrarError\(PanelUsuario\.textoEligeCategoria\(\)\)/.test(p3), true);
es('ya no hay "Tecnología" por defecto', /getElementById\('pubCategoria'\)\.value = '(Tecnología)'/.test(p3), false);
// --- "Elige una categoría" en los 17 idiomas de la página (qu y ay usan español) ---
var i18n = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
var tabla = new Function(/var CATEGORIA_ELIGE_I18N = \{[\s\S]*?\n\};/.exec(i18n)[0] + '; return CATEGORIA_ELIGE_I18N;')();
['es', 'en', 'pt', 'fr', 'de', 'it', 'nl', 'ru', 'zh', 'ja', 'ko', 'ar', 'hi', 'tr', 'bg'].forEach(function (l) {
    es('"Elige una categoría" existe en ' + l, typeof tabla[l] === 'string' && tabla[l].length > 2, true);
});

console.log(fallos ? 'HAY ' + fallos + ' FALLOS de ' + total + ' pruebas' : 'TODO BIEN: ' + total + ' de ' + total + ' pruebas');
process.exit(fallos ? 1 : 0);
