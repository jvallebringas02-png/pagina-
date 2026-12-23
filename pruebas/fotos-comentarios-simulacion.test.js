// SIMULACIÓN de fotos del chat, fotos de publicaciones, comentarios y reportar comentario,
// con el código REAL de la página y una base de datos / navegador FALSOS.
// NO prueba Supabase (eso lo cubren sql/*-PRUEBA.sql ni las reglas del bucket). Ejecutar: node pruebas/fotos-comentarios-simulacion.test.js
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

const JPG = [0xFF, 0xD8, 0xFF, 0xE0, 0, 0, 0, 0, 0, 0, 0, 0], PNG = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0], GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];
const archivo = (bytes, nombre, tipo, extra) => new File([Uint8Array.from(bytes), Buffer.alloc(extra || 0)], nombre, { type: tipo });
function reiniciar() {
    llamadas.length = 0; subidas.length = 0; borrados.length = 0; toasts.length = 0; errores.length = 0; avisos.length = 0; revisadas.length = 0; enVivo.length = 0;
    errorSubida = null; fallaBorrar = false; imagenRota = false; filtroDevuelve = 'segura'; dims = { w: 3000, h: 2000 }; P._enviandoFotoChat = false;
    for (const k of Object.keys(errorEn)) delete errorEn[k];
    el('chatModAlert').style.display = 'none'; el('chatModAlert').textContent = ''; el('chatFotoInput').value = 'C:\\foto.jpg';
}
const alerta = () => el('chatModAlert').textContent;

(async () => {
    // ===== CHAT: foto buena
    reiniciar();
    const orig = archivo(JPG, 'vacaciones.jpg', 'image/jpeg', 2000);
    await P.enviarFotoChat('conv1', 'A', orig, 'messenger');
    t('chat/ok: se reduce a 1280 px de lado largo (3000x2000 → 1280x853)', ultimoCanvas.width === 1280 && ultimoCanvas.height === 853);
    t('chat/ok: se revisa la foto REDUCIDA, no la original', revisadas.length === 1 && revisadas[0] !== orig && revisadas[0].type === 'image/jpeg');
    t('chat/ok: se sube la reducida, no la original', subidas.length === 1 && subidas[0].f === revisadas[0] && subidas[0].f !== orig);
    t('chat/ok: ruta chat/<id>/<fecha>.jpg en el bucket publicaciones', subidas[0].bucket === 'publicaciones' && /^chat\/B\/\d+\.jpg$/.test(subidas[0].p));
    t('chat/ok: se sube con tipo image/jpeg', subidas[0].o && subidas[0].o.contentType === 'image/jpeg');
    const ins = llamadas.find(l => l.tabla === 'mensajes' && l.operacion === 'insert');
    t('chat/ok: el mensaje guarda la dirección de la foto subida', ins && ins.datos.imagen_url === 'https://cdn.test/' + subidas[0].p && ins.datos.conversacion_id === 'conv1' && ins.datos.emisor_id === 'B');
    t('chat/ok: no se borra nada y el aviso se oculta', borrados.length === 0 && el('chatModAlert').style.display === 'none');
    t('chat/ok: el mensaje aparece en el chat', enVivo.length === 1);
    t('chat/ok: se limpia el selector (se puede elegir la misma foto otra vez)', el('chatFotoInput').value === '');
    t('chat/ok: se libera la memoria de la imagen', urlsLiberadas >= 1);

    // PNG/WebP pequeños: no se agrandan
    for (const [bytes, nombre, tipo] of [[PNG, 'a.png', 'image/png'], [WEBP, 'a.webp', 'image/webp']]) {
        reiniciar(); dims = { w: 800, h: 600 };
        await P.enviarFotoChat('conv1', 'A', archivo(bytes, nombre, tipo, 500), 'messenger');
        t('chat/' + tipo + ': pasa y no se agranda (800x600)', subidas.length === 1 && ultimoCanvas.width === 800 && ultimoCanvas.height === 600);
    }
    reiniciar(); dims = { w: 600, h: 3200 };
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'alta.jpg', 'image/jpeg', 100), 'messenger');
    t('chat/vertical: el lado largo manda (600x3200 → 240x1280)', ultimoCanvas.width === 240 && ultimoCanvas.height === 1280);

    // ===== CHAT: rechazos antes de subir
    reiniciar();
    await P.enviarFotoChat('conv1', 'A', archivo([0x4D, 0x5A, 0x90, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'virus.jpg', 'image/jpeg', 50), 'messenger');
    t('chat/falso .jpg (un .exe): no se sube y se avisa', subidas.length === 0 && /Solo se permiten fotos JPG, PNG o WebP/.test(alerta()) && el('chatModAlert').style.display === 'block');
    t('chat/falso .jpg: ni siquiera llega al filtro de contenido', revisadas.length === 0);
    reiniciar();
    await P.enviarFotoChat('conv1', 'A', archivo(GIF, 'anim.gif', 'image/gif', 50), 'messenger');
    t('chat/GIF: no se acepta', subidas.length === 0 && /Solo se permiten fotos/.test(alerta()));
    reiniciar();
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'enorme.jpg', 'image/jpeg', 16 * 1024 * 1024), 'messenger');
    t('chat/16 MB: no se sube y dice que pesa demasiado', subidas.length === 0 && /pesa demasiado/.test(alerta()));
    reiniciar(); filtroDevuelve = 'rechazada';
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('chat/filtro rechaza: no se sube y dice normas de contenido', subidas.length === 0 && /normas de contenido/.test(alerta()));
    reiniciar(); filtroDevuelve = 'error'; P._ultimoErrorFiltro = 'Filtro NSFW (carga del modelo): sin red';
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('chat/filtro falla: no se sube y se avisa sin texto técnico', subidas.length === 0 && /No pudimos verificar/.test(alerta()) && !/NSFW/.test(alerta()));
    t('chat/filtro falla: el motivo real queda en la consola', errores.some(e => String(e.join(' ')).includes('sin red')));
    reiniciar(); imagenRota = true;
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'rota.jpg', 'image/jpeg', 100), 'messenger');
    t('chat/imagen corrupta: no se sube, se avisa y la consola dice la etapa "reducir"', subidas.length === 0 && /No se pudo enviar la foto/.test(alerta()) && errores.some(e => /etapa "reducir"/.test(String(e[0]))));

    // ===== CHAT: huérfanos
    reiniciar(); errorEn['mensajes.insert'] = { code: '42501', message: 'new row violates row-level security policy' };
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('huérfano/privacidad: se subió y luego se BORRÓ la misma ruta', subidas.length === 1 && borrados.length === 1 && borrados[0][0] === subidas[0].p);
    t('huérfano/privacidad: aviso amable y el mensaje no aparece', /no recibe mensajes nuevos/.test(alerta()) && enVivo.length === 0);
    reiniciar(); errorEn['mensajes.insert'] = { code: '23514', message: 'Contenido no permitido' };
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('huérfano/disparador: se borra la foto y la consola dice la etapa "guardar"', borrados.length === 1 && /No se pudo enviar la foto/.test(alerta()) && errores.some(e => /etapa "guardar"/.test(String(e[0]))));
    reiniciar(); errorSubida = { message: 'Payload too large' };
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('subida falla: no hay mensaje, no se intenta borrar y la consola dice "subir"', llamadas.every(l => l.tabla !== 'mensajes') && borrados.length === 0 && errores.some(e => /etapa "subir"/.test(String(e[0]))));
    reiniciar(); errorEn['mensajes.insert'] = { code: '42501', message: 'rls' }; fallaBorrar = true;
    await P.enviarFotoChat('conv1', 'A', archivo(JPG, 'x.jpg', 'image/jpeg', 100), 'messenger');
    t('si no se puede borrar la huérfana: no revienta, avisa en la consola', borrados.length === 1 && avisos.length >= 1 && /no recibe mensajes nuevos/.test(alerta()));

    // ===== CHAT: doble clic
    reiniciar();
    const f1 = archivo(JPG, 'x.jpg', 'image/jpeg', 100);
    await Promise.all([P.enviarFotoChat('conv1', 'A', f1, 'messenger'), P.enviarFotoChat('conv1', 'A', f1, 'messenger')]);
    t('doble envío seguido: solo se sube una vez', subidas.length === 1);
    await P.enviarFotoChat('conv1', 'A', f1, 'messenger');
    t('después se puede enviar otra', subidas.length === 2);

    // ===== PUBLICACIONES: peso
    reiniciar(); el('publicarAlert'); P._fotosSeleccionadas = [];
    el('publicarAlert').style.display = 'none';
    await P.onFotosSeleccionadas([archivo(JPG, 'grande.jpg', 'image/jpeg', 9 * 1024 * 1024)]);
    t('publicación/9 MB: se rechaza con aviso y no entra a la lista', /pesa demasiado \(máximo 8 MB\)/.test(el('publicarAlert').textContent) && P._fotosSeleccionadas.length === 0);
    t('publicación/9 MB: ni siquiera se analiza', revisadas.length === 0);
    await P.onFotosSeleccionadas([archivo(JPG, 'normal.jpg', 'image/jpeg', 2 * 1024 * 1024)]);
    t('publicación/2 MB: entra a la lista', P._fotosSeleccionadas.length === 1 && revisadas.length === 1);
    await P.onFotosSeleccionadas([archivo(JPG, 'justo.jpg', 'image/jpeg', 8 * 1024 * 1024 - 12)]);
    t('publicación/justo 8 MB: se acepta', P._fotosSeleccionadas.length === 2);
    await P.onFotosSeleccionadas([archivo(JPG, 'v.mp4', 'video/mp4', 10)]);
    t('publicación/video: sigue rechazado', /No se permiten videos/.test(el('publicarAlert').textContent) && P._fotosSeleccionadas.length === 2);

    // ===== COMENTARIOS
    const enviar = async txt => { reiniciar(); el('commentInput-p1').value = txt; el('commentsList-p1').innerHTML = '<span>Sé el primero en comentar.</span>'; await P.enviarComentarioFB('p1'); };
    const guardados = () => llamadas.filter(l => l.tabla === 'comentarios' && l.operacion === 'insert');
    await enviar('escríbeme al whatsapp');
    t('comentario/whatsapp: NO se guarda y se avisa', guardados().length === 0 && toasts.length === 1 && /Por tu seguridad/.test(toasts[0]));
    t('comentario/whatsapp: el texto se queda en el campo', el('commentInput-p1').value === 'escríbeme al whatsapp');
    await enviar('llámame al 987654321');
    t('comentario/teléfono: NO se guarda', guardados().length === 0 && /Por tu seguridad/.test(toasts[0]));
    await enviar('hazme un yape');
    t('comentario/yape: NO se guarda', guardados().length === 0);
    await enviar('w h a t s a p p');
    t('comentario/whatsapp con letras sueltas: NO se guarda', guardados().length === 0);
    await enviar('venden c0caina?');
    t('comentario/contenido prohibido: NO se guarda', guardados().length === 0 && /no está permitido/.test(toasts[0]));
    await enviar('a'.repeat(1001));
    t('comentario/1001 caracteres: NO se guarda', guardados().length === 0 && /muy largo/.test(toasts[0]));
    await enviar('a'.repeat(1000));
    t('comentario/1000 caracteres: sí se guarda', guardados().length === 1);
    await enviar('   ');
    t('comentario/solo espacios: no hace nada', guardados().length === 0 && toasts.length === 0);
    await enviar('¿Sigue disponible? ¿Hacen envíos?');
    t('comentario/normal: se guarda con usuario, producto y texto', guardados().length === 1 && JSON.stringify(guardados()[0].datos) === JSON.stringify({ usuario_id: 'B', producto_id: 'p1', texto: '¿Sigue disponible? ¿Hacen envíos?' }));
    t('comentario/normal: aparece en la lista con Eliminar y sin Reportar', /delete-btn/.test(el('commentsList-p1').innerHTML) && !/report-btn/.test(el('commentsList-p1').innerHTML) && el('commentInput-p1').value === '');
    await enviar('Lo dejas en S/ 150000?');
    t('comentario/precio con moneda: se guarda', guardados().length === 1);
    await enviar('buena disciplina y talla xxxl');
    t('comentario/"disciplina" y "xxxl": no son falsos positivos', guardados().length === 1);
    reiniciar(); el('commentInput-p1').value = 'hola'; errorEn['comentarios.insert'] = { code: '23514', message: 'Contenido no permitido' };
    await P.enviarComentarioFB('p1');
    t('comentario/el disparador de Supabase lo frena: aviso claro, sin texto técnico', toasts.length === 1 && /no está permitido/.test(toasts[0]) && !/23514|Contenido no permitido/.test(toasts[0]) && errores.length === 1);
    reiniciar(); el('commentInput-p1').value = 'hola'; errorEn['comentarios.insert'] = { message: 'Failed to fetch' };
    await P.enviarComentarioFB('p1');
    t('comentario/falla la red: aviso "Error al comentar"', /Error al comentar: Failed to fetch/.test(toasts[0]));

    // ===== LISTA: Reportar solo en los ajenos
    reiniciar(); el('commentsList-p1').innerHTML = '';
    await P.cargarComentariosFB('p1');
    const html = el('commentsList-p1').innerHTML;
    t('lista: el comentario ajeno tiene Reportar con su id y su autor', /reportarComentario\('c-ajeno', 'A'\)/.test(html));
    t('lista: el comentario propio tiene Eliminar y NO Reportar', /eliminarComentario\('c-mio'\)/.test(html) && !/reportarComentario\('c-mio'/.test(html));

    // ===== REPORTAR COMENTARIO
    reiniciar(); P.reportarComentario('c-ajeno', 'A');
    t('reportar/se abre el cuadro "Reportar comentario" con vista previa', el('modalReportar').style.display === 'flex' && el('reportarTitulo').textContent === 'Reportar comentario' && el('reportarPregunta').textContent.includes('Texto del comentario ajeno'));
    await P.enviarReporte();
    const rep = llamadas.find(l => l.tabla === 'reportes');
    t('reportar/manda comentario_id, reportado y quien reporta', rep && rep.datos.comentario_id === 'c-ajeno' && rep.datos.usuario_reportado_id === 'A' && rep.datos.usuario_reporta_id === 'B');
    t('reportar/NO manda el texto (lo copia Supabase) ni mensaje_id ni producto', !('texto_comentario' in rep.datos) && !('mensaje_id' in rep.datos) && rep.datos.producto_id === null);
    t('reportar/aviso "este comentario" y el cuadro se cierra', /este comentario/.test(toasts[0]) && el('modalReportar').style.display === 'none' && P._comentarioReportando === null);
    reiniciar(); P.reportarComentario('c-ajeno', 'A'); errorEn['reportes.insert'] = { code: '23505', message: 'duplicate key' };
    await P.enviarReporte();
    t('reportar/duplicado: "Ya reportaste este comentario"', el('reportarAlert').textContent === 'Ya reportaste este comentario. Lo estamos revisando.');
    reiniciar(); el('modalReportar').style.display = 'none'; P.reportarComentario('c-mio', 'B');
    t('reportar/su propio comentario: no abre nada', el('modalReportar').style.display === 'none');
    reiniciar(); P.reportarComentario('c-ajeno', 'A'); P.cerrarModalReportar();
    P.abrirModalReportarUsuario('A', 'Ana'); await P.enviarReporte();
    t('reportar/cerrar sin enviar no arrastra el comentario a un reporte de usuario', !('comentario_id' in llamadas.find(l => l.tabla === 'reportes').datos));
    reiniciar(); P.reportarComentario('c-ajeno', 'A'); P.cerrarModalReportar();
    P.abrirModalReportar('prod-9'); await P.enviarReporte();
    t('reportar/ni a un reporte de publicación', !('comentario_id' in llamadas.find(l => l.tabla === 'reportes').datos));
    reiniciar(); P.reportarComentario('c-ajeno', 'A'); P.cerrarModalReportar();
    P.abrirModalReportarMensaje('m1', 'A', 'hola'); await P.enviarReporte();
    t('reportar/ni a un reporte de mensaje', !('comentario_id' in llamadas.find(l => l.tabla === 'reportes').datos) && llamadas.find(l => l.tabla === 'reportes').datos.mensaje_id === 'm1');

    // ===== FOTO DE PERFIL Y PORTADA
    P.cargarMiPerfilFB = () => {};
    const ultimoToast = () => toasts[toasts.length - 1];
    reiniciar();
    await P.subirFotoPerfil(archivo(JPG, 'yo.jpg', 'image/jpeg', 3000));
    t('perfil/ok: se reduce a 800 px (3000x2000 → 800x533)', ultimoCanvas.width === 800 && ultimoCanvas.height === 533);
    t('perfil/ok: se revisa la foto reducida y esa misma se sube', revisadas.length === 1 && subidas.length === 1 && subidas[0].f === revisadas[0] && subidas[0].f.type === 'image/jpeg');
    t('perfil/ok: bucket avatars, ruta perfiles/<id>/foto_perfil_<fecha>.jpg', subidas[0].bucket === 'avatars' && /^perfiles\/B\/foto_perfil_\d+\.jpg$/.test(subidas[0].p));
    const upd = llamadas.find(l => l.tabla === 'usuarios' && l.operacion === 'update');
    t('perfil/ok: el perfil guarda la dirección de la foto subida', upd && upd.datos.foto_perfil === 'https://cdn.test/' + subidas[0].p);
    t('perfil/ok: aviso de éxito y selector limpio', /Foto de perfil actualizada/.test(ultimoToast()) && el('inputFotoPerfil').value === '');
    reiniciar(); el('inputPortada').value = 'C:\\p.jpg'; dims = { w: 4000, h: 1500 };
    await P.subirPortada(archivo(PNG, 'portada.png', 'image/png', 3000));
    t('portada/ok: se reduce a 1600 px (4000x1500 → 1600x600)', ultimoCanvas.width === 1600 && ultimoCanvas.height === 600);
    t('portada/ok: bucket portadas y columna foto_portada', subidas[0].bucket === 'portadas' && /^portadas\/B\/portada_\d+\.jpg$/.test(subidas[0].p) && llamadas.some(l => l.tabla === 'usuarios' && 'foto_portada' in l.datos));
    t('portada/ok: selector limpio', el('inputPortada').value === '');
    reiniciar();
    await P.subirFotoPerfil(archivo(GIF, 'anim.gif', 'image/gif', 100));
    t('perfil/GIF: ya no se acepta (un GIF animado se saltaría el filtro)', subidas.length === 0 && /Solo se permiten fotos JPG, PNG o WebP/.test(ultimoToast()));
    reiniciar();
    await P.subirPortada(archivo([0x4D, 0x5A, 0x90, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'virus.png', 'image/png', 50));
    t('portada/un .exe renombrado: no se sube', subidas.length === 0 && revisadas.length === 0 && /Solo se permiten fotos/.test(ultimoToast()));
    reiniciar();
    await P.subirFotoPerfil(archivo(JPG, 'grande.jpg', 'image/jpeg', 6 * 1024 * 1024));
    t('perfil/6 MB: no se sube (máximo 5 MB, como antes)', subidas.length === 0 && /pesa demasiado \(máximo 5 MB\)/.test(ultimoToast()));
    reiniciar(); filtroDevuelve = 'rechazada';
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('perfil/el filtro la rechaza: no se sube ni se guarda en el perfil', subidas.length === 0 && !llamadas.some(l => l.tabla === 'usuarios') && /normas de contenido/.test(ultimoToast()));
    reiniciar(); filtroDevuelve = 'rechazada';
    await P.subirPortada(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('portada/el filtro la rechaza: no se sube', subidas.length === 0 && /normas de contenido/.test(ultimoToast()));
    reiniciar(); filtroDevuelve = 'error'; P._ultimoErrorFiltro = 'Filtro NSFW: sin red';
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('perfil/el filtro falla: no se sube, aviso sin texto técnico y motivo en la consola', subidas.length === 0 && /No pudimos verificar/.test(ultimoToast()) && !/NSFW/.test(ultimoToast()) && errores.some(e => String(e.join(' ')).includes('sin red')));
    reiniciar(); errorEn['usuarios.update'] = { message: 'permission denied' };
    await P.subirFotoPerfil(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('perfil/si el perfil no se actualiza: se borra la foto subida (en su bucket) y se avisa', borrados.length === 1 && borrados[0][0] === subidas[0].p && /Error al subir foto: permission denied/.test(ultimoToast()));
    reiniciar(); errorSubida = { message: 'Payload too large' };
    await P.subirPortada(archivo(JPG, 'x.jpg', 'image/jpeg', 100));
    t('portada/si la subida falla: no se toca el perfil ni se intenta borrar', !llamadas.some(l => l.tabla === 'usuarios') && borrados.length === 0 && /Error al subir portada/.test(ultimoToast()));

    // ===== PUBLICACIONES: reducir y revisar la foto ya reducida
    reiniciar(); P._fotosSeleccionadas = []; el('publicarAlert').style.display = 'none'; dims = { w: 2000, h: 3000 };
    const origPub = archivo(JPG, 'tel.jpg', 'image/jpeg', 2000);
    await P.onFotosSeleccionadas([origPub]);
    const guardada = P._fotosSeleccionadas[0];
    t('publicación/JPG: se reduce a 1600 px (2000x3000 → 1067x1600)', ultimoCanvas.width === 1067 && ultimoCanvas.height === 1600);
    t('publicación/JPG: lo que queda en la lista es la foto reducida, no la original', guardada && guardada !== origPub && guardada.type === 'image/jpeg' && /\.jpg$/.test(guardada.name));
    t('publicación/JPG: el filtro revisó esa misma foto reducida', revisadas.length === 1 && revisadas[0] === guardada);
    t('publicación/JPG: el nombre original (que puede traer datos) ya no viaja', !/tel/.test(guardada.name));
    t('publicación/JPG: la extensión de la ruta sale del tipo comprobado', P._extensionImagen(guardada) === 'jpg');
    reiniciar(); ultimoCanvas = null;
    const gif = archivo(GIF, 'anim.gif', 'image/gif', 500);
    await P.onFotosSeleccionadas([gif]);
    t('publicación/GIF: se acepta sin tocarla (conserva la animación)', P._fotosSeleccionadas.includes(gif) && ultimoCanvas === null && P._extensionImagen(gif) === 'gif');
    const antesDeFalsa = P._fotosSeleccionadas.length; reiniciar();
    await P.onFotosSeleccionadas([archivo([0x4D, 0x5A, 0x90, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'virus.jpg', 'image/jpeg', 50)]);
    t('publicación/un .exe con nombre .jpg: no entra a la lista', P._fotosSeleccionadas.length === antesDeFalsa && /Solo se permiten fotos/.test(el('publicarAlert').textContent) && revisadas.length === 0);
    reiniciar(); filtroDevuelve = 'rechazada'; const antesRech = P._fotosSeleccionadas.length;
    await P.onFotosSeleccionadas([archivo(JPG, 'x.jpg', 'image/jpeg', 100)]);
    t('publicación/el filtro la rechaza: no entra', P._fotosSeleccionadas.length === antesRech && /normas de contenido/.test(el('publicarAlert').textContent));
    reiniciar(); filtroDevuelve = 'error'; P._ultimoErrorFiltro = 'Filtro NSFW: sin red';
    await P.onFotosSeleccionadas([archivo(JPG, 'x.jpg', 'image/jpeg', 100)]);
    t('publicación/el filtro falla: aviso sin texto técnico', /No pudimos verificar/.test(el('publicarAlert').textContent) && !/NSFW/.test(el('publicarAlert').textContent));

    console.log(mal ? 'HAY FALLAS: ' + mal + ' (de ' + (ok + mal) + ')' : 'TODO BIEN (' + ok + ' comprobaciones)');
    process.exit(mal ? 1 : 0);
})().catch(e => { console.log('ERROR EN LA SIMULACIÓN:', e && e.stack || e); process.exit(2); });
