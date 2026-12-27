// Fila de redes para compartir un anuncio (se usa en la ventana "Compartir" y en el anuncio abierto)
window.filaCompartir = function (leer) {
    var fila = document.createElement('div');
    fila.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:14px 0;';
    var redes = [
        ['WhatsApp', '#1faa53', function (u, t) { return 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + u); }],
        ['Facebook', '#1877f2', function (u) { return 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(u); }],
        ['Telegram', '#229ed9', function (u, t) { return 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t); }],
        ['X', '#111111', function (u, t) { return 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t); }],
        ['Correo', '#6b7280', function (u, t) { return 'mailto:?subject=' + encodeURIComponent(t) + '&body=' + encodeURIComponent(t + ' ' + u); }]
    ];
    if (navigator.share) redes.push(['Más opciones', '#6d5ce7', null]);
    redes.forEach(function (red) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = red[0];
        b.style.cssText = 'border:0;border-radius:20px;padding:9px 14px;cursor:pointer;color:#fff;font:600 13px system-ui,sans-serif;background:' + red[1];
        b.onclick = function () {
            var d = leer();
            if (!d.id) return;
            var url = location.origin + '/api/anuncio?id=' + encodeURIComponent(d.id);
            var texto = '📦 Mira esto en remarket-db: ' + d.titulo;
            if (!red[2]) navigator.share({ title: d.titulo, text: texto, url: url }).catch(function () {});
            else if (red[0] === 'Correo') location.href = red[2](url, texto);
            else window.open(red[2](url, texto), '_blank', 'noopener');
        };
        fila.appendChild(b);
    });
    return fila;
};

// Ventanita de compartir para las tarjetas de búsqueda (con o sin registro)
window.abrirCompartirAnuncio = function (id, titulo) {
    var fondo = document.createElement('div'), caja = document.createElement('div');
    fondo.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    caja.style.cssText = 'background:#fff;color:#1f2937;border-radius:16px;padding:20px;width:100%;max-width:380px;font-family:system-ui,sans-serif';
    var t = document.createElement('strong');
    t.textContent = 'Compartir: ' + titulo;
    var cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.textContent = 'Cerrar';
    cerrar.style.cssText = 'width:100%;border:0;border-radius:10px;padding:10px;cursor:pointer';
    cerrar.onclick = function () { fondo.remove(); };
    fondo.onclick = function (ev) { if (ev.target === fondo) fondo.remove(); };
    var fila = window.filaCompartir(function () { return { id: id, titulo: titulo }; });
    var copiar = document.createElement('button');
    copiar.type = 'button';
    copiar.textContent = '🔗 Copiar enlace';
    copiar.style.cssText = 'border:1px solid #d1d5db;background:#fff;border-radius:20px;padding:9px 14px;cursor:pointer';
    copiar.onclick = function () {
        var url = location.origin + '/api/anuncio?id=' + encodeURIComponent(id);
        navigator.clipboard.writeText(url).then(
            function () { copiar.textContent = '✅ Copiado'; },
            function () { window.prompt('Copia este enlace:', url); });
    };
    fila.appendChild(copiar);
    caja.append(t, fila, cerrar);
    fondo.appendChild(caja);
    document.body.appendChild(fondo);
};

// Pone la fila en la ventana "Compartir publicación", antes de "Copiar enlace"
(function () {
    var copiar = document.querySelector('#modalCompartirFB [onclick*="copiarEnlaceCompartir"]');
    if (!copiar) return;
    // Ventana compacta: vista previa pequeña y las redes arriba
    var css = document.createElement('style');
    var m = '#modalCompartirFB ';
    css.textContent = m + '.preview-compartir{display:grid;grid-template-columns:72px 1fr;align-items:center}' +
        m + '.preview-compartir-header,' + m + '.preview-compartir-desc{display:none}' +
        m + '.preview-compartir-body{grid-column:2;grid-row:1;padding:8px 12px}' +
        m + '.preview-compartir-imagen{grid-column:1;grid-row:1;width:72px;height:72px;min-height:0;overflow:hidden;padding:0}' +
        m + '.preview-compartir-imagen img{width:72px!important;height:72px!important;object-fit:cover}' +
        m + '.compartir-opcion-header{padding:9px 4px}' +
        // En pantallas anchas: dos columnas, con el mensaje privado a la derecha
        '@media (min-width:720px){' +
        m + '.modal-fb{width:92vw;max-width:780px;max-height:96vh;overflow:auto}' +
        m + '.compartir-opciones{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto 1fr;column-gap:20px;align-items:start}' +
        m + '.compartir-opciones>*{grid-column:1}' +
        m + '#compartirOpcionMensaje{grid-column:2;grid-row:1/span 5;border-bottom:0}' +
        m + '#compartirOpcionMensaje .compartir-opcion-contenido{padding-left:4px}}';
    document.head.appendChild(css);

    // En el celular, "Enviar por mensaje privado" empieza cerrado; se abre al tocarlo
    var abrirOriginal = PanelUsuario.abrirModalCompartirFB;
    PanelUsuario.abrirModalCompartirFB = function () {
        var cerrar = function () { if (!matchMedia('(min-width:720px)').matches) document.getElementById('compartirOpcionMensaje').classList.remove('abierta'); };
        var r = abrirOriginal.apply(this, arguments);
        cerrar();
        if (r && r.then) r.then(cerrar);
        return r;
    };

    // "Copiar enlace" copia el enlace que muestra la foto en las redes
    var copiarOriginal = PanelUsuario.copiarEnlaceCompartir;
    PanelUsuario.copiarEnlaceCompartir = async function () {
        var id = this._productoCompartiendo;
        await copiarOriginal.apply(this, arguments);
        if (id) await navigator.clipboard.writeText(location.origin + '/api/anuncio?id=' + encodeURIComponent(id));
    };

    var opcion = document.getElementById('compartirOpcionMensaje') || copiar.closest('.compartir-opcion');
    opcion.parentNode.insertBefore(window.filaCompartir(function () {
        return {
            id: PanelUsuario._productoCompartiendo,
            titulo: document.getElementById('compartirPreviewTitulo').textContent
        };
    }), opcion);
})();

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
    // El anuncio se muestra dentro de la página: en el centro (visitante) o en el muro (con sesión)
    var estilo = crear('style', '.ea-host>:not(.ea-caja){display:none!important}' +
        '.ea-caja{scroll-margin-top:110px;background:#fff;color:#1f2937;border-radius:16px;overflow:hidden;width:100%;box-shadow:0 4px 20px rgba(0,0,0,.08);font-family:system-ui,sans-serif}' +
        '.ea-fotos{background:#f9fafb;padding:12px}.ea-datos{padding:20px;overflow-wrap:anywhere}' +
        '.ea-grande{width:100%;height:min(36vh,300px);object-fit:contain;display:block}' +
        '.ea-mini{display:flex;gap:8px;overflow-x:auto;padding-top:10px}.ea-mini button{border:2px solid transparent;border-radius:8px;padding:0;background:#fff;cursor:pointer;flex:none}' +
        '.ea-mini button[aria-current=true]{border-color:#6d5ce7}.ea-mini img{width:56px;height:56px;object-fit:cover;display:block;border-radius:6px}' +
        '.ea-cerrar{margin:12px;border:0;background:#ede9fe;color:#5b21b6;border-radius:20px;padding:8px 14px;cursor:pointer;font-weight:600}' +
        '.ea-contactar{width:100%;border:0;border-radius:12px;background:#059669;color:#fff;font:700 17px system-ui,sans-serif;padding:14px;cursor:pointer;margin-top:16px}');
    var caja = crear('div', ''), fotos = crear('div', ''), datos = crear('div', '');
    var cerrar = crear('button', '← Volver al inicio');
    caja.className = 'ea-caja'; fotos.className = 'ea-fotos'; datos.className = 'ea-datos'; cerrar.className = 'ea-cerrar';
    cerrar.type = 'button';
    var panel = document.getElementById('userPanelView'), anfitrion = null;
    function colocar() {
        var destino = panel && panel.classList.contains('active')
            ? panel.querySelector('.user-panel-center')
            : document.querySelector('#publicView .content-section');
        if (!destino || destino === anfitrion) return;
        if (anfitrion) anfitrion.classList.remove('ea-host');
        anfitrion = destino;
        destino.classList.add('ea-host');
        destino.prepend(caja);
        setTimeout(function () { caja.scrollIntoView({ block: 'start' }); }, 300);
    }
    var vigia = new MutationObserver(colocar);
    function quitar() {
        if (!anfitrion) return;
        vigia.disconnect();
        anfitrion.classList.remove('ea-host');
        anfitrion = null;
        caja.remove();
        document.removeEventListener('click', alNavegar, true);
        history.replaceState(null, '', location.pathname);
    }
    // Si la persona usa el menú o el buscador, se cierra el anuncio para mostrar lo que pidió
    function alNavegar(ev) {
        var t = ev.target;
        if (t.closest('.ea-caja, #accountBtn')) return;
        if (t.closest('header button, header a, #userPanelLeft [onclick], [class*="quick"] button')) quitar();
    }
    cerrar.onclick = quitar;
    caja.append(cerrar, datos);
    document.head.append(estilo);
    if (panel) vigia.observe(panel, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('click', alNavegar, true);
    document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && ev.target.closest && ev.target.closest('header')) quitar();
    }, true);
    colocar();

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
        if (!lista.length) lista = ['/portada.png']; // anuncio sin foto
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
            caja.insertBefore(fotos, datos);
        }
        datos.append(crear('h2', p.titulo, 'margin:0 0 10px;font-size:24px;line-height:1.25;color:#1f2937;'));
        if (Number(p.precio) > 0) datos.append(crear('p', 'S/ ' + p.precio, 'font-size:30px;font-weight:800;color:#0a8a5a;margin:0 0 10px;'));
        if (p.modalidad) datos.append(crear('span', p.modalidad, 'display:inline-block;background:#ede9fe;color:#5b21b6;border-radius:14px;padding:4px 12px;font-size:13px;text-transform:capitalize;'));
        // Contactar: no aparece en tu propio anuncio
        var vendedor = p.usuario_id || p.vendedor_id || p.user_id;
        var sesion = (await supabase.auth.getSession()).data.session;
        if (vendedor && !(sesion && sesion.user.id === vendedor)) {
            var contactar = crear('button', '📞 Contactar vendedor');
            contactar.type = 'button';
            contactar.className = 'ea-contactar';
            contactar.onclick = function () {
                // Sin sesión pide registrarse; con sesión abre el chat
                PanelUsuario.iniciarConversacionDirecta(vendedor);
            };
            datos.append(contactar);
        }
        datos.append(crear('p', 'Compartir', 'margin:18px 0 0;font-size:13px;color:#6b7280;'));
        datos.append(window.filaCompartir(function () { return { id: id, titulo: p.titulo }; }));
        datos.append(crear('p', p.descripcion, 'white-space:pre-wrap;font-size:15px;line-height:1.6;margin:16px 0 0;'));
    } catch (e) {
        console.error('enlace-anuncio:', e);
        datos.append(crear('p', 'No se pudo cargar el anuncio. Inténtalo de nuevo.'));
    }
})();
