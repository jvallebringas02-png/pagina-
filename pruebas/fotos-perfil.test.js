// SIMULACION de foto de perfil y portada con el codigo REAL y un navegador / base de datos FALSOS.
// Ejecutar: node pruebas/fotos-perfil.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// --- mundo falso
const elementos = {};
const el = id => {
    if (elementos[id]) return elementos[id];
    const e = { id, textContent: '', value: '', innerHTML: '', className: '', style: {}, checked: false, files: [],
        insertAdjacentHTML(pos, html) { this.innerHTML = pos === 'afterbegin' ? html + this.innerHTML : this.innerHTML + html; },
        querySelector: () => null, remove() {} };
    if (/^comment-/.test(id)) e.querySelector = sel => /comment-text/.test(sel) ? { textContent: 'Texto del comentario ajeno' } : null;
    return (elementos[id] = e);
};
const llamadas = [], subidas = [], borrados = [], toasts = [], errores = [], avisos = [];
const errorEn = {};              // 'tabla.operacion' → error que devuelve UNA vez
let errorSubida = null, fallaBorrar = false, imagenRota = false, dims = { w: 3000, h: 2000 }, ultimoCanvas = null;
let motivoElegido = 'Spam', objetosURL = 0, urlsLiberadas = 0;
function resultado(r) {
    const k = r.tabla + '.' + r.operacion;
    if (errorEn[k]) { const e = errorEn[k]; delete errorEn[k]; return { data: null, error: e }; }
    if (k === 'mensajes.insert') return { data: { id: 'm-nuevo', emisor_id: 'B', texto_original: '📷 Foto' }, error: null };
    if (k === 'comentarios.insert') return { data: { id: 'c-nuevo' }, error: null };
    if (k === 'comentarios.select') return { data: [{ id: 'c-ajeno', usuario_id: 'A', texto: 'hola', created_at: '2026-12-21T10:00:00Z', likes_count: 0 }, { id: 'c-mio', usuario_id: 'B', texto: 'mío', created_at: '2026-12-21T10:01:00Z', likes_count: 0 }], error: null };
    if (k === 'perfiles_publicos.select') return { data: { nombres: 'Ana', apellidos: 'Pérez', foto_perfil: '' }, error: null };
    return { data: null, error: null };
}
function consulta(tabla, operacion, datos) {
    const r = { tabla, operacion, datos }; llamadas.push(r);
    const q = {};
    ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single'].forEach(m => { q[m] = () => q; });
    q.then = (res, rej) => Promise.resolve(resultado(r)).then(res, rej);
    return q;
}
const consola = { log() {}, warn: (...a) => avisos.push(a), error: (...a) => errores.push(a) };
const ctx = {
    console: consola, setTimeout, clearTimeout, Date, JSON, Math, String, Array, Object, Promise, Error, Number, parseInt, Uint8Array, Blob, File,
    document: {
        getElementById: el,
        querySelector: sel => /reportarMotivo/.test(sel) ? { value: motivoElegido } : null,
        querySelectorAll: () => [],
        createElement: tag => tag === 'canvas'
            ? (ultimoCanvas = { width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {}, set fillStyle(v) {} }),
                toBlob: cb => cb(new Blob([new Uint8Array(900)], { type: 'image/jpeg' })) })
            : { style: {}, appendChild() {}, setAttribute() {} },
        addEventListener() {}, body: { appendChild() {} }
    },
    Image: class { set src(v) { this._s = v; setTimeout(() => { if (imagenRota) this.onerror(); else { this.naturalWidth = dims.w; this.naturalHeight = dims.h; this.onload(); } }, 0); } get src() { return this._s; } },
    URL: { createObjectURL: () => { objetosURL++; return 'blob:x'; }, revokeObjectURL: () => { urlsLiberadas++; } },
    usuarioActual: { id: 'B', nombres: 'Bea', apellidos: 'Ruiz' },
    toggleAuthModal() {},
    supabase: {
        from: tabla => ({ insert: d => consulta(tabla, 'insert', d), select: () => consulta(tabla, 'select'), update: d => consulta(tabla, 'update', d), delete: () => consulta(tabla, 'delete') }),
        storage: { from: bucket => ({
            upload: async (p, f, o) => { subidas.push({ bucket, p, f, o }); return { error: errorSubida }; },
            remove: async ps => { borrados.push(ps); if (fallaBorrar) throw new Error('sin permiso'); return { error: null }; },
            getPublicUrl: p => ({ data: { publicUrl: 'https://cdn.test/' + p } }) }) }
    },
    localStorage: { getItem: () => null, setItem() {} }, navigator: { language: 'es' }, location: { hash: '' }
};
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['panel-usuario-1.js', 'panel-usuario-2.js', 'panel-usuario-3.js']) {
    vm.runInContext(fs.readFileSync(path.join(raiz, 'js/modules', f), 'utf8') + '\n;this.PanelUsuario = PanelUsuario;', ctx, { filename: f });
}
const P = ctx.PanelUsuario;
P.mostrarToast = m => toasts.push(m);
let filtroDevuelve = 'segura', revisadas = [], enVivo = [];
P.fotoEsSegura = async f => { revisadas.push(f); return filtroDevuelve; };
P.fotoTieneQRProhibido = async () => ({ resultado: 'segura', qrTexto: null });
P.leerTextoDeImagen = async () => '';
P.agregarMensajeEnVivo = m => enVivo.push(m);
P.cargarMiPerfilFB = () => { P._recargado = true; };
P.limpiarCacheFeed = () => { P._cacheLimpia = true; };
const JPG = [0xFF, 0xD8, 0xFF, 0xE0, 0, 0, 0, 0, 0, 0, 0, 0], GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0];
const archivo = (bytes, nombre, tipo, extra) => new File([Uint8Array.from(bytes), Buffer.alloc(extra || 0)], nombre, { type: tipo });
const BASE = 'https://x.supabase.co/storage/v1/object/public/';
function reiniciar() {
    llamadas.length = 0; subidas.length = 0; borrados.length = 0; toasts.length = 0; errores.length = 0; avisos.length = 0; revisadas.length = 0;
    errorSubida = null; fallaBorrar = false; imagenRota = false; filtroDevuelve = 'segura'; dims = { w: 3000, h: 2000 };
    P._subiendoFotoUsuario = false; P._recargado = false; P._cacheLimpia = false;
    for (const k of Object.keys(errorEn)) delete errorEn[k];
    ctx.usuarioActual.foto_perfil = BASE + 'avatars/perfiles/B/foto_perfil_1.jpg';
    ctx.usuarioActual.foto_portada = BASE + 'portadas/portadas/B/portada_1.jpg';
    el('inputFotoPerfil').value = 'C:\\f.jpg'; el('inputPortada').value = 'C:\\f.jpg';
}
(async () => {
    // _rutaPropiaEnBucket
    const r = (u, b, p) => P._rutaPropiaEnBucket(u, b, p);
    t('ruta: propia', r(BASE + 'avatars/perfiles/B/a.jpg?t=1', 'avatars', 'perfiles/B/') === 'perfiles/B/a.jpg');
    t('ruta: de otro usuario → null', r(BASE + 'avatars/perfiles/Z/a.jpg', 'avatars', 'perfiles/B/') === null);
    t('ruta: con .. → null', r(BASE + 'avatars/perfiles/B/../Z/a.jpg', 'avatars', 'perfiles/B/') === null);
    t('ruta: con .. codificado → null', r(BASE + 'avatars/perfiles/B/%2e%2e/Z/a.jpg', 'avatars', 'perfiles/B/') === null);
    t('ruta: otro bucket → null', r(BASE + 'portadas/perfiles/B/a.jpg', 'avatars', 'perfiles/B/') === null);
    t('ruta: url vacia/externa → null', r('', 'avatars', 'perfiles/B/') === null && r('https://google.com/a.jpg', 'avatars', 'perfiles/B/') === null);

    // Perfil OK
    reiniciar();
    await P.subirFotoPerfil(archivo(JPG, 'yo.jpg', 'image/jpeg', 2000));
    t('perfil/ok: reduce a 512 de lado largo', ultimoCanvas.width === 512 && ultimoCanvas.height === 341);
    t('perfil/ok: revisa la foto reducida', revisadas.length === 1 && revisadas[0].type === 'image/jpeg');
    t('perfil/ok: sube a avatars/perfiles/B/foto_perfil_<n>.jpg', subidas.length === 1 && subidas[0].bucket === 'avatars' && /^perfiles\/B\/foto_perfil_\d+\.jpg$/.test(subidas[0].p));
    t('perfil/ok: contentType image/jpeg', subidas[0].o && subidas[0].o.contentType === 'image/jpeg');
    const up = llamadas.find(l => l.tabla === 'usuarios' && l.operacion === 'update');
    t('perfil/ok: guarda foto_perfil', up && up.datos.foto_perfil === 'https://cdn.test/' + subidas[0].p);
    t('perfil/ok: usuarioActual actualizado', ctx.usuarioActual.foto_perfil === 'https://cdn.test/' + subidas[0].p);
    t('perfil/ok: borra la foto vieja propia', borrados.length === 1 && borrados[0][0] === 'perfiles/B/foto_perfil_1.jpg');
    t('perfil/ok: limpia cache y recarga', P._cacheLimpia && P._recargado);
    t('perfil/ok: limpia el input', el('inputFotoPerfil').value === '');
    t('perfil/ok: no hay errores', errores.length === 0);

    // Portada OK
    reiniciar(); dims = { w: 4000, h: 1000 };
    await P.subirPortada(archivo(JPG, 'p.jpg', 'image/jpeg', 2000));
    t('portada/ok: reduce a 1600', ultimoCanvas.width === 1600 && ultimoCanvas.height === 400);
    t('portada/ok: bucket portadas, ruta portadas/B/portada_<n>.jpg', subidas.length === 1 && subidas[0].bucket === 'portadas' && /^portadas\/B\/portada_\d+\.jpg$/.test(subidas[0].p));
    const up2 = llamadas.find(l => l.tabla === 'usuarios' && l.operacion === 'update');
    t('portada/ok: guarda foto_portada', up2 && up2.datos.foto_portada === 'https://cdn.test/' + subidas[0].p);
    t('portada/ok: borra portada vieja', borrados.length === 1 && borrados[0][0] === 'portadas/B/portada_1.jpg');

    // Foto vieja ajena no se borra
    reiniciar(); ctx.usuarioActual.foto_perfil = BASE + 'avatars/perfiles/Z/ajena.jpg';
    await P.subirFotoPerfil(archivo(JPG, 'yo.jpg', 'image/jpeg', 100));
    t('vieja ajena: no se borra', borrados.length === 0 && subidas.length === 1);

    // Rechazos: no se sube nada
    const rechazos = [
        ['renombrado (GIF como .jpg)', () => archivo(GIF, 'x.jpg', 'image/jpeg', 100), 'no es una imagen válida'],
        ['texto como .jpg', () => archivo([0x68, 0x6f, 0x6c, 0x61, 0, 0, 0, 0, 0, 0, 0, 0], 'x.jpg', 'image/jpeg', 100), 'no es una imagen válida'],
        ['mas de 10 MB', () => archivo(JPG, 'x.jpg', 'image/jpeg', 10 * 1024 * 1024 + 10), 'pesa demasiado'],
    ];
    for (const [n, mk, txt] of rechazos) {
        reiniciar(); await P.subirFotoPerfil(mk());
        t('rechazo/' + n + ': nada se sube ni se guarda', subidas.length === 0 && !llamadas.some(l => l.operacion === 'update'));
        t('rechazo/' + n + ': aviso claro', toasts.some(m => m.includes(txt)));
        t('rechazo/' + n + ': input limpio y bloqueo liberado', el('inputFotoPerfil').value === '' && P._subiendoFotoUsuario === false);
    }
    reiniciar(); filtroDevuelve = 'rechazada';
    await P.subirPortada(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('filtro rechaza: nada se sube', subidas.length === 0 && toasts.some(m => m.includes('no está permitida')));
    reiniciar(); filtroDevuelve = 'error';
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('filtro con error: falla cerrado, nada se sube', subidas.length === 0 && toasts.some(m => m.includes('No se pudo verificar')));
    reiniciar(); imagenRota = true;
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('imagen rota: nada se sube', subidas.length === 0 && toasts.some(m => m.includes('No se pudo leer')));

    // Fallos de subida / guardado
    reiniciar(); errorSubida = { message: 'x' };
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('falla subida: aviso, sin guardar ni borrar la vieja', toasts.some(m => m.includes('No se pudo subir')) && !llamadas.some(l => l.operacion === 'update') && borrados.length === 0 && ctx.usuarioActual.foto_perfil.includes('foto_perfil_1'));
    reiniciar(); errorEn['usuarios.update'] = { message: 'rls' };
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('falla guardar: borra el archivo huerfano nuevo y conserva la vieja', borrados.length === 1 && borrados[0][0] === subidas[0].p && ctx.usuarioActual.foto_perfil.includes('foto_perfil_1'));
    reiniciar(); fallaBorrar = true;
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('falla borrar vieja: igual queda OK', toasts.some(m => m.includes('actualizada')) && ctx.usuarioActual.foto_perfil.includes('cdn.test'));

    // Doble subida
    reiniciar();
    const a = P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    const b = P.subirPortada(archivo(JPG, 'y.jpg', 'image/jpeg', 100));
    await Promise.all([a, b]);
    t('doble subida: solo una a la vez', subidas.length === 1 && toasts.some(m => m.includes('Espera')));

    // Texto del codigo y SQL
    const js = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-2.js'), 'utf8');
    t('html: inputs aceptan solo jpeg/png/webp', (js.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || []).length >= 2);
    const sq = f => fs.readFileSync(path.join(raiz, 'sql-perfil', f), 'utf8');
    t('sql B: limite 3 MB y solo jpeg', /file_size_limit\s*=\s*3145728/.test(sq('parte-B-limites-del-bucket.sql')) && /image\/jpeg/.test(sq('parte-B-limites-del-bucket.sql')));
    t('sql C: 3 politicas restrictivas', (sq('parte-C-cada-uno-su-carpeta.sql').match(/as restrictive/gi) || []).length === 3);
    t('sql A: solo lectura', !/\b(insert|update|delete|drop|alter|create)\b/i.test(sq('parte-A-mirar-sin-cambiar-nada.sql').replace(/--.*$/gm, '')));
    console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' comprobaciones)');
    if (mal) process.exit(1);
})();
