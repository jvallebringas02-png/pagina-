// Si la dirección trae ?producto=ID, muestra ese anuncio (con o sin registro).
(async function () {
    var id = new URLSearchParams(location.search).get('producto');
    if (!id) return;

    function crear(etiqueta, texto, css) {
        var e = document.createElement(etiqueta);
        e.textContent = texto || '';
        e.style.cssText = css || '';
        return e;
    }
    var fondo = crear('div', '', 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;');
    var caja = crear('div', '', 'background:#fff;color:#222;border-radius:16px;padding:20px;max-width:480px;width:100%;max-height:90vh;overflow:auto;font-family:system-ui,sans-serif;');
    var cerrar = crear('button', '✕ Cerrar', 'float:right;border:0;background:#eee;border-radius:16px;padding:6px 12px;cursor:pointer;');
    cerrar.type = 'button';
    cerrar.onclick = function () {
        fondo.remove();
        history.replaceState(null, '', location.pathname);
    };
    caja.append(cerrar);
    fondo.append(caja);
    document.body.append(fondo);

    try {
        // Solo anuncios aprobados
        var r = await supabase.from('productos').select('*').eq('id', id).eq('estado', 'aprobado').maybeSingle();
        if (r.error) throw r.error;
        var p = r.data;
        if (!p) {
            caja.append(crear('p', 'Este anuncio ya no está disponible.'));
            return;
        }
        caja.append(crear('h2', p.titulo, 'margin:0 0 8px;clear:both;'));
        [].concat(p.fotos || []).forEach(function (url) {
            var img = crear('img', '', 'width:100%;border-radius:8px;margin-bottom:8px;');
            img.src = url;
            img.alt = p.titulo;
            caja.append(img);
        });
        if (Number(p.precio) > 0) caja.append(crear('p', 'S/ ' + p.precio, 'font-size:22px;font-weight:700;color:#0a8a5a;margin:4px 0;'));
        if (p.modalidad) caja.append(crear('p', p.modalidad, 'margin:4px 0;color:#666;'));
        caja.append(crear('p', p.descripcion, 'white-space:pre-wrap;'));
    } catch (e) {
        console.error('enlace-anuncio:', e);
        caja.append(crear('p', 'No se pudo cargar el anuncio. Inténtalo de nuevo.'));
    }
})();
