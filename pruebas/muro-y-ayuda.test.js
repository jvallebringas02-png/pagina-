// Muro de 6 por página + "Ayuda y legal" (BITACORA-MURO-Y-AYUDA.md).   node pruebas/muro-y-ayuda.test.js
var fs = require('fs'), path = require('path');
var raiz = path.join(__dirname, '..');
function leer(r) { return fs.readFileSync(path.join(raiz, r), 'utf8'); }
var html = leer('index.html'), css = leer('css/estilos.css'), p1 = leer('js/modules/panel-usuario-1.js'), i18n = leer('js/i18n.js');
var total = 0, fallos = 0;
function es(desc, real, esperado) { total++; if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + JSON.stringify(esperado) + '\n   salió:    ' + JSON.stringify(real)); } }

// --- muro ---
es('el muro muestra 6 por página', /feedTamanoPagina: 6,/.test(p1), true);
es('ya no queda feedTamanoPagina: 10', /feedTamanoPagina: 10/.test(p1), false);
es('la clave de la caché lleva el tamaño de página', /'remarket_feed_cache_p' \+ this\.feedTamanoPagina \+ '_'/.test(p1), true);
es('limpiarCacheFeed sigue borrando todas las claves (incluidas las viejas)', /k\.indexOf\('remarket_feed_cache_'\) === 0/.test(p1), true);
// --- ayuda y legal: escritorio y celular ---
['', 'Movil'].forEach(function (suf) {
    es('existe el bloque de ayuda' + (suf ? ' (celular)' : ''), html.indexOf('id="panelAyuda' + suf + '"') !== -1, true);
    ['Reclamos', 'Contacto', 'Terminos', 'Seguridad'].forEach(function (k) {
        es('el enlace ' + k + (suf ? ' (celular)' : '') + ' tiene id para traducirse', html.indexOf('id="ayuda' + k + suf + '"') !== -1, true);
        es('el enlace ' + k + (suf ? ' (celular)' : '') + ' está en el mapa de traducciones', i18n.indexOf('ayuda' + k + suf + ':') !== -1, true);
    });
});
var der = /<aside class="user-panel-right"[\s\S]*?<\/aside>/.exec(html)[0];
es('el bloque va en la columna derecha, entre el asistente y los patrocinadores', der.indexOf('assistantSlotRight') < der.indexOf('id="panelAyuda"') && der.indexOf('id="panelAyuda"') < der.indexOf('sponsorsSlotRight'), true);
var izq = /<aside class="user-panel-left"[\s\S]*?<\/aside>/.exec(html)[0];
es('la copia del celular va dentro del menú de la izquierda', izq.indexOf('id="panelAyudaMovil"') !== -1, true);
// Cada enlace llama a lo mismo que el pie
['iniciarReclamoGuiado', 'iniciarContactoGuiado', 'mostrarTerminos', 'iniciarSeguridadGuiado'].forEach(function (f) {
    es('"' + f + '" lo usan el pie y los dos bloques', (html.match(new RegExp('Institucional\\.' + f + '\\(\\)', 'g')) || []).length, 3);
});
// Las claves de traducción que reutilizamos existen en los idiomas
['footer_reclamos', 'footer_contacto', 'footer_terminos', 'quick_seguridad'].forEach(function (k) {
    es('la clave ' + k + ' existe en es y en en', i18n.indexOf(k + ':') !== -1, true);
});
// --- CSS ---
es('en celular el bloque del menú se muestra, y la regla va DESPUÉS de la que lo oculta', css.lastIndexOf('.panel-ayuda-movil { display: flex; }') > css.indexOf('.panel-ayuda-movil { display: none; }'), true);
es('la columna derecha sigue oculta en celular', /\.user-panel-right \{ display: none !important; \}/.test(css), true);
es('el pie deja espacio abajo para el botón verde', /footer\{[^}]*padding: 40px 30px 90px/.test(css), true);
es('el paginador deja espacio abajo', /\.paginacion \{ margin-bottom: 70px !important; \}/.test(css), true);
// --- iconos: Font Awesome (los emojis salían como cuadros vacíos en algunos equipos) ---
es('los 8 iconos de ayuda son de Font Awesome', (html.match(/<i class="fas fa-(book|envelope|file-lines|lock) panel-ayuda-icono" aria-hidden="true"><\/i>/g) || []).length, 8);
es('los bloques de ayuda ya no usan emojis', /panel-ayuda[\s\S]{0,1200}(📖|✉️|📄|🔒)[\s\S]*?sponsorsSlotRight/.test(html.split('id="assistantSlotRight"')[1] || ''), false);
es('Font Awesome se carga en la página', /font-awesome\/6\.4\.0\/css\/all\.min\.css/.test(html), true);
es('el icono tiene estilo', /\.panel-ayuda-icono \{/.test(css), true);
// --- accesibilidad ---
es('el botón verde de mensajes tiene aria-label', /id="floatingChatBtn"[^>]*aria-label="Mensajes"/.test(html), true);

console.log(fallos ? 'HAY ' + fallos + ' FALLOS de ' + total + ' pruebas' : 'TODO BIEN: ' + total + ' de ' + total + ' pruebas');
process.exit(fallos ? 1 : 0);
