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
    var estilo = crear('style', '.ea-fondo{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:12px}' +
        '.ea-caja{position:relative;background:#fff;color:#1f2937;border-radius:18px;width:100%;max-width:860px;max-height:92vh;overflow:auto;font-family:system-ui,sans-serif;display:flex;flex-wrap:wrap}' +
        '.ea-fotos{flex:1 1 360px;background:#f3f4f6;padding:12px;min-width:0}.ea-datos{flex:1 1 300px;padding:48px 24px 24px;min-width:0;overflow-wrap:anywhere}' +
        '.ea-grande{width:100%;height:min(60vh,460px);object-fit:contain;display:block}' +
        '.ea-mini{display:flex;gap:8px;overflow-x:auto;padding-top:10px}.ea-mini button{border:2px solid transparent;border-radius:8px;padding:0;background:#fff;cursor:pointer;flex:none}' +
        '.ea-mini button[aria-current=true]{border-color:#6d5ce7}.ea-mini img{width:56px;height:56px;object-fit:cover;display:block;border-radius:6px}' +
        '.ea-cerrar{position:absolute;top:10px;right:10px;border:0;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.25);border-radius:20px;padding:8px 14px;cursor:pointer}');
    var fondo = crear('div', ''), caja = crear('div', ''), fotos = crear('div', ''), datos = crear('div', '');
    var cerrar = crear('button', '✕ Cerrar');
    fondo.className = 'ea-fondo'; caja.className = 'ea-caja'; fotos.className = 'ea-fotos'; datos.className = 'ea-datos'; cerrar.className = 'ea-cerrar';
    cerrar.type = 'button';
    cerrar.onclick = function () {
        fondo.remove();
        history.replaceState(null, '', location.pathname);
    };
    caja.append(datos, cerrar);
    fondo.append(caja);
    document.head.append(estilo);
    document.body.append(fondo);

    try {
        // Solo anuncios aprobados
        var r = await supabase.from('productos').select('*').eq('id', id).eq('estado', 'aprobado').maybeSingle();
        if (r.error) throw r.error;
        var p = r.data;
        if (!p) {
            datos.append(crear('p', 'Este anuncio ya no está disponible.'));
            return;
        }
        var lista = [].concat(p.fotos || []);
        if (lista.length) {
            var grande = crear('img', ''), mini = crear('div', '');
            grande.className = 'ea-grande'; mini.className = 'ea-mini';
            grande.src = lista[0]; grande.alt = p.titulo;
            fotos.append(grande);
            if (lista.length > 1) {
                lista.forEach(function (url, i) {
                    var b = crear('button', ''), img = crear('img', '');
                    b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1)); b.setAttribute('aria-current', i === 0);
                    img.src = url; img.alt = '';
                    b.append(img);
                    b.onclick = function () {
                        grande.src = url;
                        mini.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-current', x === b); });
                    };
                    mini.append(b);
                });
                fotos.append(mini);
            }
            caja.prepend(fotos);
        }
        datos.append(crear('h2', p.titulo, 'margin:0 0 10px;font-size:24px;line-height:1.25;color:#1f2937;'));
        if (Number(p.precio) > 0) datos.append(crear('p', 'S/ ' + p.precio, 'font-size:30px;font-weight:800;color:#0a8a5a;margin:0 0 10px;'));
        if (p.modalidad) datos.append(crear('span', p.modalidad, 'display:inline-block;background:#ede9fe;color:#5b21b6;border-radius:14px;padding:4px 12px;font-size:13px;text-transform:capitalize;'));
        datos.append(crear('p', p.descripcion, 'white-space:pre-wrap;font-size:15px;line-height:1.6;margin:16px 0 0;'));
    } catch (e) {
        console.error('enlace-anuncio:', e);
        datos.append(crear('p', 'No se pudo cargar el anuncio. Inténtalo de nuevo.'));
    }
})();
