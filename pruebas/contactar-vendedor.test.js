// Ventana "Contactar" del comprador (ContactosPagina.abrirContactar) y su conexión con el botón de las tarjetas.
// Código REAL de la página con navegador y base de datos FALSOS. No prueba Supabase (eso lo cubre sql/contactos-lectura-vendedor.sql).
// Ejecutar: node pruebas/contactar-vendedor.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// --- navegador falso mínimo
class Nodo {
    constructor(tag) { this.tag = tag; this.children = []; this.style = {}; this.className = ''; this._t = ''; this.attrs = {}; this.parent = null; this.removed = false; }
    appendChild(c) { this.children.push(c); c.parent = this; return c; }
    removeChild(c) { this.children = this.children.filter(x => x !== c); }
    remove() { if (this.parent) this.parent.removeChild(this); this.removed = true; }
    setAttribute(k, v) { this.attrs[k] = v; }
    select() {}
    set textContent(v) { this._t = String(v); this.children = []; }
    get textContent() { return this._t + this.children.map(c => c.nodeType === 3 ? c.data : c.textContent).join(''); }
}
function todos(n, sal) { sal = sal || []; sal.push(n); (n.children || []).forEach(c => { if (c.nodeType !== 3) todos(c, sal); }); return sal; }
const body = new Nodo('body');
const teclas = [];
const document = {
    body,
    createElement: tag => new Nodo(tag),
    createTextNode: data => ({ nodeType: 3, data }),
    addEventListener: (ev, f) => { if (ev === 'keydown') teclas.push(f); },
    removeEventListener: (ev, f) => { const i = teclas.indexOf(f); if (i > -1) teclas.splice(i, 1); },
    execCommand: () => true
};
const toasts = [], avisos = [], loginAbierto = [], pendientes = [], chats = [], copiados = [], llamadasRpc = [];
let respuestaRpc = { data: [], error: null }, soltarRpc = null, clipboardOk = true;
const ctx = {
    console: { log() {}, error() {}, warn: (...a) => avisos.push(a) },
    setTimeout, clearTimeout, document, Promise, JSON, Array, Object, String, Number, encodeURIComponent, Error,
    window: { usuarioActual: { id: 'COMPRADOR' } },
    location: { origin: 'https://remarket.test' },
    navigator: { clipboard: { writeText: txt => { copiados.push(txt); return clipboardOk ? Promise.resolve() : Promise.reject(new Error('denegado')); } } },
    toggleAuthModal: v => loginAbierto.push(v),
    guardarAccionPendienteLogin: a => pendientes.push(a),
    PanelUsuario: { mostrarToast: m => toasts.push(m), iniciarConversacionDirecta: id => chats.push(id) },
    supabase: { rpc: (nombre, args) => { llamadasRpc.push({ nombre, args }); return soltarRpc ? soltarRpc.then(() => respuestaRpc) : Promise.resolve(respuestaRpc); } }
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(raiz, 'js/modules/contactos.js'), 'utf8') + '\n;this.ContactosPagina = ContactosPagina;', ctx, { filename: 'contactos.js' });
const C = ctx.ContactosPagina;
const ventana = () => body.children.filter(c => c.className === 'contactar-fondo');
const enlaces = () => ventana().length ? todos(ventana()[0]).filter(n => n.tag === 'a') : [];
const boton = clase => todos(ventana()[0]).find(n => n.className === clase);
const texto = () => ventana().length ? ventana()[0].textContent : '';
const reiniciar = () => { C.cerrarContactar(); body.children = []; toasts.length = avisos.length = loginAbierto.length = pendientes.length = chats.length = copiados.length = llamadasRpc.length = 0; respuestaRpc = { data: [], error: null }; soltarRpc = null; clipboardOk = true; ctx.window.usuarioActual = { id: 'COMPRADOR' }; };
const MEDIOS = [{ tipo: 'whatsapp', valor: '+51987654321' }, { tipo: 'instagram', valor: 'tienda_x' }, { tipo: 'correo', valor: 'venta@correo.com' }];

(async () => {
    // ===== sin sesión / propio
    reiniciar(); ctx.window.usuarioActual = null;
    await C.abrirContactar('VENDEDOR', 'Bicicleta', 'P1');
    t('sin sesión: no se abre la ventana, se pide iniciar sesión y se recuerda la acción', ventana().length === 0 && loginAbierto[0] === true && pendientes[0].tipo === 'contactar' && pendientes[0].usuarioId === 'VENDEDOR');
    t('sin sesión: no se consulta nada a la base', llamadasRpc.length === 0);
    reiniciar();
    await C.abrirContactar('COMPRADOR', 'Mi anuncio', 'P1');
    t('anuncio propio: aviso y sin ventana', ventana().length === 0 && /propia publicación/.test(toasts[0]) && llamadasRpc.length === 0);
    reiniciar(); await C.abrirContactar('', 'x', 'P1');
    t('sin vendedor: no hace nada', ventana().length === 0 && llamadasRpc.length === 0);

    // ===== con medios
    reiniciar(); respuestaRpc = { data: MEDIOS, error: null };
    await C.abrirContactar('VENDEDOR', 'Bicicleta aro 26', 'P1');
    t('pide los medios del vendedor a la función de Supabase', llamadasRpc.length === 1 && llamadasRpc[0].nombre === 'medios_de_contacto' && llamadasRpc[0].args.p_usuario === 'VENDEDOR');
    t('la ventana muestra el título del anuncio y los 3 medios', ventana().length === 1 && /Bicicleta aro 26/.test(texto()) && /\+51987654321/.test(texto()) && /tienda_x/.test(texto()) && /venta@correo\.com/.test(texto()));
    const hrefs = enlaces().map(a => a.href);
    const wa = hrefs.find(h => h.startsWith('https://wa.me/'));
    t('WhatsApp: número sin "+", con mensaje que nombra el anuncio y trae su enlace', wa && wa.startsWith('https://wa.me/51987654321?text=') && decodeURIComponent(wa).includes('Bicicleta aro 26') && decodeURIComponent(wa).includes('https://remarket.test/api/anuncio?id=P1'));
    t('Instagram y correo apuntan a su sitio', hrefs.includes('https://www.instagram.com/tienda_x/') && hrefs.some(h => h.startsWith('https://mail.google.com/mail/?view=cm&fs=1&to=venta%40correo.com&')));
    t('los enlaces externos abren en pestaña nueva y sin dar acceso a esta página', enlaces().every(a => a.target === '_blank' && /noopener/.test(a.rel)));
    t('aviso de seguridad al salir de remarket-db', /sales de remarket-db/.test(texto()) && /pagos por adelantado/.test(texto()));
    t('el botón del chat de remarket-db siempre está', !!boton('contactar-chat'));
    t('hay un botón Copiar por cada medio', todos(ventana()[0]).filter(n => n.className === 'contactar-copiar').length === 3);

    // copiar
    const copiarWa = todos(ventana()[0]).filter(n => n.className === 'contactar-copiar')[0];
    copiarWa.onclick(); await new Promise(r => setTimeout(r, 5));
    t('Copiar: copia el dato del medio (no el enlace) y lo confirma', copiados[0] === '+51987654321' && copiarWa.textContent === '✅ Copiado');
    await new Promise(r => setTimeout(r, 1900));
    t('Copiar: el botón vuelve a su texto', copiarWa.textContent === '📋 Copiar');
    clipboardOk = false; copiarWa.onclick(); await new Promise(r => setTimeout(r, 5));
    t('Copiar: si el navegador no deja, lo dice', /No se pudo copiar/.test(copiarWa.textContent));

    // chat
    boton('contactar-chat').onclick();
    t('el botón del chat cierra la ventana y abre el chat con ese vendedor', ventana().length === 0 && chats.length === 1 && chats[0] === 'VENDEDOR');

    // ===== cerrar
    reiniciar(); respuestaRpc = { data: MEDIOS, error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1'); boton('contactar-cerrar').onclick();
    t('Cerrar: quita la ventana y el atajo del teclado', ventana().length === 0 && teclas.length === 0);
    await C.abrirContactar('VENDEDOR', 'X', 'P1'); teclas[0]({ key: 'Escape' });
    t('Escape cierra la ventana', ventana().length === 0 && teclas.length === 0);
    await C.abrirContactar('VENDEDOR', 'X', 'P1'); const fondo = ventana()[0]; fondo.onclick({ target: fondo.children[0] });
    t('un clic DENTRO de la ventana no la cierra', ventana().length === 1);
    fondo.onclick({ target: fondo });
    t('un clic en el fondo oscuro sí la cierra', ventana().length === 0);
    await C.abrirContactar('VENDEDOR', 'X', 'P1'); await C.abrirContactar('VENDEDOR', 'Y', 'P2');
    t('abrir dos veces no apila ventanas ni atajos', ventana().length === 1 && teclas.length === 1 && /Y/.test(texto()));

    // ===== casos raros
    reiniciar(); respuestaRpc = { data: [], error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('sin medios registrados: lo dice y deja el chat', /no registró otros medios/.test(texto()) && !!boton('contactar-chat') && enlaces().length === 0 && !/sales de remarket-db/.test(texto()));
    reiniciar(); respuestaRpc = { data: null, error: { message: 'permission denied' } };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('si la base falla: aviso claro, chat disponible y motivo en la consola', /No se pudieron cargar/.test(texto()) && !!boton('contactar-chat') && avisos.length === 1);
    reiniciar(); respuestaRpc = { data: 'basura', error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('si la base devuelve algo que no es una lista: se trata como sin medios', /no registró otros medios/.test(texto()));
    reiniciar(); respuestaRpc = { data: [
        { tipo: 'whatsapp', valor: 'javascript:alert(1)' }, { tipo: 'whatsapp', valor: '+51987654321"><img src=x>' }, { tipo: 'xss', valor: 'hola' },
        { tipo: 'instagram', valor: 'a b' }, { tipo: 'telegram', valor: '../../x' }, { tipo: 'correo', valor: 'no-es-correo' }, { tipo: 'tiktok', valor: 123 }, null, 'texto',
        { tipo: 'telegram', valor: 'tienda_ok' }
    ], error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('datos raros o peligrosos de la base: no se muestran ni se arma ningún enlace con ellos', enlaces().length === 1 && enlaces()[0].href === 'https://t.me/tienda_ok' && !/javascript|img|xss/.test(texto()));
    reiniciar(); respuestaRpc = { data: ['whatsapp', 'telefono', 'correo', 'telegram', 'facebook', 'instagram', 'tiktok'].map((tp, i) => ({ tipo: tp, valor: tp === 'correo' ? 'a@b.co' : tp === 'whatsapp' || tp === 'telefono' ? '+5198765432' + i : 'usuario' + i + 'aaa' })), error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('máximo 5 medios aunque la base mande más', enlaces().length === 5);
    reiniciar(); respuestaRpc = { data: [{ tipo: 'whatsapp', valor: '+51987654321' }, { tipo: 'whatsapp', valor: '+51999999999' }], error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('un tipo repetido se muestra una sola vez', enlaces().length === 1);
    reiniciar(); respuestaRpc = { data: [{ tipo: 'whatsapp', valor: ' +51 987-654-321 ' }], error: null };
    await C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('el número se limpia igual que al guardarlo (espacios y guiones)', enlaces()[0].href.startsWith('https://wa.me/51987654321?'));
    reiniciar(); respuestaRpc = { data: MEDIOS, error: null };
    await C.abrirContactar('VENDEDOR', '<img src=x onerror=alert(1)>', 'P1');
    t('un título con código HTML se muestra como texto, sin activarse', ventana()[0].textContent.includes('<img src=x onerror=alert(1)>') && todos(ventana()[0]).every(n => n.tag !== 'img'));
    reiniciar(); respuestaRpc = { data: MEDIOS, error: null };
    await C.abrirContactar('VENDEDOR', '', null);
    t('sin título ni anuncio: mensaje genérico del perfil', decodeURIComponent(enlaces().find(a => a.href.startsWith('https://wa.me/')).href).includes('vi tu perfil en remarket-db'));

    // ===== la cierran mientras carga
    reiniciar(); respuestaRpc = { data: MEDIOS, error: null };
    let liberar; soltarRpc = new Promise(r => { liberar = r; });
    const abrir = C.abrirContactar('VENDEDOR', 'X', 'P1');
    t('mientras carga se ve "Cargando…"', /Cargando/.test(texto()));
    const cuerpoViejo = todos(ventana()[0]).find(n => n.className === 'contactar-cuerpo');
    C.cerrarContactar(); liberar(); await abrir;
    t('si la cierran mientras carga: no revienta ni pinta nada', ventana().length === 0 && chats.length === 0 && /Cargando/.test(cuerpoViejo.textContent) && !/\+51987654321/.test(cuerpoViejo.textContent));

    // ===== conexión con el botón Contactar de las tarjetas (ui-controller.js)
    const ui = fs.readFileSync(path.join(raiz, 'js/modules/ui-controller.js'), 'utf8');
    const ini = ui.indexOf('    contactarProducto: function'); const fin = ui.indexOf('\n    mostrarResultadosPersonas:', ini);
    const UI = vm.runInNewContext('({' + ui.slice(ini, fin).replace(/,\s*$/, '') + '})', {
        ContactosPagina: undefined, PanelUsuario: undefined, confirm: () => false });
    const probar = (extra) => {
        const reg = { modal: [], chat: [], publicar: [] };
        const c = Object.assign({ confirm: () => true,
            ContactosPagina: { abrirContactar: (...a) => reg.modal.push(a) },
            PanelUsuario: { iniciarConversacionDirecta: id => reg.chat.push(id), iniciarPublicacionDesdeAsistente: x => reg.publicar.push(x) } }, extra || {});
        const U = vm.runInNewContext('({' + ui.slice(ini, fin).replace(/,\s*$/, '') + '})', c);
        return { U, reg };
    };
    let p = probar(); p.U.contactarProducto('V1', 'Bici', 'P9');
    t('botón Contactar con vendedor: abre la ventana con usuario, título y anuncio', p.reg.modal.length === 1 && p.reg.modal[0].join('|') === 'V1|Bici|P9' && p.reg.chat.length === 0);
    p = probar({ ContactosPagina: undefined }); p.U.contactarProducto('V1', 'Bici', 'P9');
    t('si la ventana no está cargada: abre el chat directo, como antes', p.reg.chat[0] === 'V1');
    p = probar(); p.U.contactarProducto(null, 'Bici', null);
    t('anuncio de ejemplo (sin vendedor): sigue invitando a publicar, sin ventana', p.reg.modal.length === 0 && p.reg.chat.length === 0 && p.reg.publicar[0] === 'Bici');
    t('las dos tarjetas (catálogo y resultados) mandan data-producto en el botón Contactar', (ui.match(/data-ui-accion="contactar" data-usuario="' \+ escVal\(art\.usuario_id\) \+ '" data-producto="' \+ escVal\(art\.id\) \+ '"/g) || []).length === 2);
    t('el clic de la tarjeta pasa el anuncio a contactarProducto', ui.includes("UIController.contactarProducto(d.usuario || null, d.titulo || '', d.producto || null);"));
    t('contactos.js se carga en index.html', /js\/modules\/contactos\.js/.test(fs.readFileSync(path.join(raiz, 'index.html'), 'utf8')) && /contactos\.css/.test(fs.readFileSync(path.join(raiz, 'index.html'), 'utf8')));

    // ===== botón Contactar en el muro (publicaciones de otras personas, con sesión iniciada)
    {
        const registro = { modal: [], chat: [] };
        let articulo = null;
        const c1 = { console, setTimeout, Date, JSON, Math, String, Array, Object, Number, parseInt,
            usuarioActual: { id: 'YO' }, UbicacionUsuario: { ciudad: 'Lima' },
            document: { querySelector: sel => { c1.ultimoSel = sel; return articulo; }, getElementById: () => null, addEventListener() {} },
            ContactosPagina: { abrirContactar: (...a) => registro.modal.push(a) } };
        c1.window = c1; vm.createContext(c1);
        vm.runInContext(fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-1.js'), 'utf8') + '\n;this.PanelUsuario = PanelUsuario;', c1, { filename: 'panel-usuario-1.js' });
        const PU = c1.PanelUsuario;
        PU.tiempoRelativo = () => 'hace un momento'; PU.iniciarConversacionDirecta = id => registro.chat.push(id);
        const post = (usuario) => PU.renderPost({ id: 'P1', titulo: 'Silla antigua', usuario_id: usuario, precio: 100, modalidad: 'venta', ciudad: 'Callao', created_at: '2026-08-26T10:00:00Z' }, { nombres: 'Juan', apellidos: 'Juan' }, false);
        const deOtro = post('VENDEDOR'), propio = post('YO');
        t('muro: la publicación de otra persona tiene el botón Contactar', /Ver formas de contacto<\/span><\/button>/.test(deOtro));
        t('muro: el botón está debajo del precio, antes de las vistas', deOtro.indexOf('Ver formas de contacto') > deOtro.indexOf('feed-post-price') && deOtro.indexOf('Ver formas de contacto') < deOtro.indexOf('feed-post-stats'));
        t('muro: en tu propia publicación NO hay botón Contactar', !/contactarPublicacion/.test(propio) && /Compartir/.test(propio));
        t('muro: una publicación sin autor tampoco lo muestra', !/contactarPublicacion/.test(post('')));
        articulo = { getAttribute: k => k === 'data-autor' ? 'VENDEDOR' : null, querySelector: sel => sel === '.feed-post-title' ? { textContent: 'Silla antigua' } : null };
        PU.contactarPublicacion('P1');
        t('muro: Contactar abre la ventana con el vendedor, el título y la publicación', registro.modal.length === 1 && registro.modal[0].join('|') === 'VENDEDOR|Silla antigua|P1' && registro.chat.length === 0);
        t('muro: la búsqueda de la publicación no se deja romper por comillas en el id', (PU.contactarPublicacion('P"1'), c1.ultimoSel === '.feed-post[data-id="P1"]'));
        articulo = null; registro.modal.length = 0;
        PU.contactarPublicacion('P-que-ya-no-esta');
        t('muro: si la publicación ya no está en pantalla, no hace nada', registro.modal.length === 0 && registro.chat.length === 0);
        articulo = { getAttribute: () => 'VENDEDOR', querySelector: () => null };
        PU.contactarPublicacion('P1');
        t('muro: sin título visible igual abre la ventana', registro.modal.length === 1 && registro.modal[0][1] === '');
        delete c1.ContactosPagina; registro.modal.length = 0;
        PU.contactarPublicacion('P1');
        t('muro: si la ventana no está cargada, abre el chat directo', registro.chat[0] === 'VENDEDOR' && registro.modal.length === 0);
        const css = fs.readFileSync(path.join(raiz, 'css/estilos.css'), 'utf8');
        t('estilos: la barra de acciones del muro ya no tiene 4 columnas fijas (con 5 botones se partía)', !/\.feed-post-actions \{[^}]*repeat\(4/.test(css) && /\.feed-post-actions \{[^}]*grid-auto-flow: column/.test(css));
    }

    console.log(mal ? 'HAY FALLAS: ' + mal + ' (de ' + (ok + mal) + ')' : 'TODO BIEN (' + ok + ' comprobaciones)');
    process.exit(mal ? 1 : 0);
})().catch(e => { console.log('ERROR EN LA PRUEBA:', e && e.stack || e); process.exit(2); });
