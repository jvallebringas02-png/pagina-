// SIMULACIÓN del flujo "reportar un mensaje" con el código REAL de la página y una base de datos FALSA.
// Cubre lo que se ve y lo que se manda; NO prueba Supabase (eso lo cubre sql/reportar-mensaje-PRUEBA.sql).
// Ejecutar: node pruebas/mensajes-reportar-simulacion.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// --- mundo falso: documento, sesión, Supabase y avisos
const elementos = {};
const el = id => elementos[id] || (elementos[id] = { id, textContent: '', value: '', innerHTML: '', className: '', style: {}, checked: false });
let motivoElegido = 'Acoso o comportamiento abusivo';
const llamadas = [], toasts = [];
let errorSiguiente = null, authAbierto = false;
const ctx = {
    console, setTimeout, clearTimeout, Date, JSON, Math, String, Array, Object, Promise,
    document: {
        getElementById: el,
        querySelector: sel => /reportarMotivo/.test(sel) ? { value: motivoElegido } : null,
        querySelectorAll: () => [], createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }),
        addEventListener() {}, body: { appendChild() {} }
    },
    usuarioActual: { id: 'B', nombre: 'Bea' },
    toggleAuthModal: () => { authAbierto = true; },
    supabase: {
        from: tabla => ({
            insert: async datos => { llamadas.push({ tabla, datos }); const e = errorSiguiente; errorSiguiente = null; return { error: e }; },
            select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) })
        })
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

(async () => {
    // 1) Cuenta B ve los mensajes del chat: el recibido tiene 🚩, el propio tiene ✏️🗑️ y no 🚩
    const recibido = { id: 'm-recibido', emisor_id: 'A', texto_original: 'hola, prueba de reporte', created_at: '2026-12-17T10:00:00Z' };
    const propio = { id: 'm-propio', emisor_id: 'B', texto_original: 'respuesta mía', created_at: '2026-12-17T10:01:00Z' };
    const htmlRecibido = P._renderBurbuja(recibido, {}, {});
    const htmlPropio = P._renderBurbuja(propio, {}, {});
    t('el mensaje recibido muestra 🚩 con su id', htmlRecibido.includes("reportarMensajeChat('m-recibido')") && htmlRecibido.includes('🚩'));
    t('el mensaje propio NO muestra 🚩', !htmlPropio.includes('🚩') && !htmlPropio.includes('reportarMensajeChat'));
    t('el mensaje propio sigue con editar y borrar', htmlPropio.includes('editarMensajeChat') && htmlPropio.includes('borrarMensajeChat'));

    // 2) B toca la 🚩: se abre el cuadro con "Reportar mensaje" y la vista previa
    P._mensajesActuales = [recibido, propio];
    await P.reportarMensajeChat('m-recibido');
    t('se abre el cuadro de reportes', el('modalReportar').style.display === 'flex');
    t('título "Reportar mensaje"', el('reportarTitulo').textContent === 'Reportar mensaje');
    t('muestra qué mensaje se reporta', el('reportarPregunta').textContent.includes('hola, prueba de reporte'));
    t('ofrece los motivos de reporte de usuario', el('reportarOpciones').innerHTML.includes('Acoso o comportamiento abusivo'));

    // 3) B envía el reporte: lo que se manda a la base
    await P.enviarReporte();
    const r1 = llamadas[0];
    t('se inserta en la tabla reportes', r1 && r1.tabla === 'reportes');
    t('manda el id del mensaje', r1.datos.mensaje_id === 'm-recibido');
    t('manda a quién se reporta (A) y quién reporta (B)', r1.datos.usuario_reportado_id === 'A' && r1.datos.usuario_reporta_id === 'B');
    t('manda el motivo elegido y estado pendiente', r1.datos.motivo === 'Acoso o comportamiento abusivo' && r1.datos.estado === 'pendiente');
    t('NO manda el texto (lo copia Supabase)', !('mensaje_texto' in r1.datos) && !('mensaje_imagen_url' in r1.datos));
    t('aviso de éxito "este mensaje"', toasts[0] && toasts[0].includes('revisar este mensaje'));
    t('el cuadro se cierra', el('modalReportar').style.display === 'none');
    t('queda limpio el mensaje pendiente', P._mensajeReportando === null);

    // 4) B reporta de nuevo el mismo mensaje: la base responde "duplicado"
    await P.reportarMensajeChat('m-recibido');
    errorSiguiente = { code: '23505', message: 'duplicate key value violates unique constraint' };
    await P.enviarReporte();
    t('reporte repetido: aviso claro', el('reportarAlert').textContent === 'Ya reportaste este mensaje. Lo estamos revisando.');
    t('reporte repetido: el aviso es visible y de error', el('reportarAlert').style.display === 'block' && /error/.test(el('reportarAlert').className));
    t('reporte repetido: no sale texto técnico', !/duplicate|constraint/i.test(el('reportarAlert').textContent));

    // 5) B intenta reportar su propio mensaje (por ejemplo, forzando la llamada): no abre nada
    el('modalReportar').style.display = 'none';
    await P.reportarMensajeChat('m-propio');
    t('no se puede reportar el propio mensaje', el('modalReportar').style.display === 'none');

    // 6) Sin sesión: pide iniciar sesión
    const sesion = ctx.usuarioActual; ctx.usuarioActual = null; authAbierto = false;
    P.abrirModalReportarMensaje('x', 'A', 'hola');
    t('sin sesión pide iniciar sesión', authAbierto === true && el('modalReportar').style.display === 'none');
    ctx.usuarioActual = sesion;

    // 7) Los otros reportes NO cambian: reportar usuario y reportar publicación
    llamadas.length = 0; toasts.length = 0;
    P.abrirModalReportarUsuario('A', 'Ana');
    await P.enviarReporte();
    const ru = llamadas[0].datos;
    t('reportar usuario: sin mensaje_id y con el usuario', !('mensaje_id' in ru) && ru.usuario_reportado_id === 'A' && ru.producto_id === null);
    t('reportar usuario: el aviso dice "usuario" (antes decía publicación)', toasts[0].includes('a este usuario'));
    P.abrirModalReportar('prod-1');
    await P.enviarReporte();
    const rp = llamadas[1].datos;
    t('reportar publicación: sin mensaje_id y con el producto', !('mensaje_id' in rp) && rp.producto_id === 'prod-1' && rp.usuario_reportado_id === null);
    t('reportar publicación: el aviso dice "publicación"', toasts[1].includes('esta publicación'));

    // 8) Un reporte de usuario hecho DESPUÉS de uno de mensaje no arrastra el mensaje
    await P.reportarMensajeChat('m-recibido');
    P.cerrarModalReportar();                       // B se arrepiente y cierra sin enviar
    P.abrirModalReportarUsuario('A', 'Ana');
    llamadas.length = 0;
    await P.enviarReporte();
    t('cerrar sin enviar no deja el mensaje pegado al siguiente reporte', !('mensaje_id' in llamadas[0].datos));

    // 9) Si falla la red, B ve un aviso en el cuadro (no se pierde el reporte en silencio)
    P.abrirModalReportarUsuario('A', 'Ana');
    errorSiguiente = { message: 'Failed to fetch' };
    await P.enviarReporte();
    t('fallo de red: aviso en el cuadro', /No se pudo enviar el reporte/.test(el('reportarAlert').textContent) && el('reportarAlert').style.display === 'block');

    console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' comprobaciones)');
    process.exit(mal ? 1 : 0);
})().catch(e => { console.log('ERROR EN LA SIMULACIÓN:', e && e.stack || e); process.exit(2); });
