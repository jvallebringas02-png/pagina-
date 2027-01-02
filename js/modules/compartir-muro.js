// ============================================
// Compartir en el muro. En vez de la ventana flotante, «Compartir» abre una sección en el centro del muro y el
// asistente de la derecha acompaña con textos fijos (sin IA, no gasta cuota): explica cada opción, confirma lo que
// haces y avisa si algo falla. La ventana de siempre queda como respaldo y como opción «A una persona»
// (ahí vive «Promocionar», que se trabaja en otra etapa). Va DESPUÉS de institucional.js en index.html.
// ============================================
(function () {
    if (typeof PanelUsuario === 'undefined' || typeof Institucional === 'undefined' || typeof INSTITUCIONAL_TEXTOS === 'undefined') return;

    // Textos (es y en; los demás idiomas caen a español, ver Institucional.t)
    var textos = {
        es: {
            cm_volver: '← Volver al muro', cm_titulo: 'Compartir', cm_silenciar: 'Silenciar asistente', cm_activar: 'Activar asistente',
            cm_hola: '¡Hola! 😊 Vamos a mostrar {t}. ¿Cómo prefieres hacerlo?',
            cm_op_fuera: 'Por WhatsApp u otra red', cm_op_fuera_s: 'WhatsApp, Facebook, Telegram…',
            cm_op_enlace: 'Copiar enlace', cm_op_enlace_s: 'Para pegarlo donde quieras',
            cm_op_muro: 'En mi muro', cm_op_muro_s: 'Lo ven quienes ven tu muro',
            cm_op_persona: 'Promocionar', cm_op_persona_s: 'Envíalo a personas de remarket-db',
            cm_fuera_info: '¡Buena idea! Así llegas a quienes no entran seguido. Se abre tu cuenta con el mensaje ya listo, y tú solo pulsas enviar.',
            cm_fuera_ok: 'Listo, se abrió. ¿Lo compartes también por otro lado?',
            cm_saber: '¿Qué debo saber?',
            cm_fuera_saber: 'Desde ahí, la conversación es entre ustedes y yo ya no puedo ayudar. Evita pagar por adelantado y no compartas datos bancarios 💛',
            cm_enlace_info: 'Te copio el enlace y tú lo pegas donde quieras: tu estado, Instagram, TikTok… Quien lo abra verá tu anuncio.',
            cm_enlace_boton: 'Copiar enlace', cm_enlace_ok: 'Listo, ya tienes el enlace ✅ Pégalo donde quieras.',
            cm_enlace_fallo: 'No pude copiarlo automáticamente. Prueba otra vez o usa «Por WhatsApp u otra red».',
            cm_porque: '¿Por qué lo pego yo?', cm_enlace_porque: 'Instagram y TikTok no permiten compartir con un botón de una página web, por eso lo pegas tú.',
            cm_muro_info: 'Tu anuncio se publicará en tu muro, dentro de remarket-db. ¿Lo hago?',
            cm_muro_coment: 'Agrega un comentario (opcional)…', cm_muro_si: 'Sí, publicar',
            cm_muro_ok: '✅ Ya está en tu muro.', cm_muro_fallo: 'No pude publicarlo en tu muro. ¿Lo intentamos otra vez?',
            cm_persona_info: 'Elige a quién quieres enviárselo dentro de remarket-db.', cm_persona_boton: 'Elegir personas',
            cm_aviso: 'No compartas datos bancarios ni pagues fuera de remarket-db. Los acuerdos son entre usuarios; la página no interviene.',
            cm_otro: '¿Quieres compartirlo también por otro lado?',
            cm_quieto: '¿Te explico las opciones?', cm_si: 'Sí, explícame', cm_no: 'No, gracias',
            cm_explicacion: 'Tres caminos: por WhatsApp u otra red (con tu cuenta), copiar el enlace para pegarlo donde quieras, o publicarlo en tu muro.',
            cm_anuncio: 'tu anuncio'
        },
        en: {
            cm_volver: '← Back to the wall', cm_titulo: 'Share', cm_silenciar: 'Mute assistant', cm_activar: 'Turn assistant on',
            cm_hola: 'Hi! 😊 Let\'s show {t}. How would you like to do it?',
            cm_op_fuera: 'By WhatsApp or another app', cm_op_fuera_s: 'WhatsApp, Facebook, Telegram…',
            cm_op_enlace: 'Copy link', cm_op_enlace_s: 'To paste it anywhere',
            cm_op_muro: 'On my wall', cm_op_muro_s: 'Seen by people who see your wall',
            cm_op_persona: 'Promote', cm_op_persona_s: 'Send it to people on remarket-db',
            cm_fuera_info: 'Good idea! This reaches people who don\'t visit often. Your account opens with the message ready, and you just press send.',
            cm_fuera_ok: 'Done, it opened. Want to share it somewhere else too?',
            cm_saber: 'What should I know?',
            cm_fuera_saber: 'From there, the conversation is between you two and I can no longer help. Avoid paying in advance and don\'t share bank details 💛',
            cm_enlace_info: 'I\'ll copy the link and you paste it anywhere: your status, Instagram, TikTok… Whoever opens it will see your listing.',
            cm_enlace_boton: 'Copy link', cm_enlace_ok: 'Done, you have the link ✅ Paste it anywhere.',
            cm_enlace_fallo: 'I couldn\'t copy it automatically. Try again or use "By WhatsApp or another app".',
            cm_porque: 'Why do I paste it?', cm_enlace_porque: 'Instagram and TikTok don\'t allow sharing with a button on a web page, so you paste it yourself.',
            cm_muro_info: 'Your listing will be posted on your wall, inside remarket-db. Shall I?',
            cm_muro_coment: 'Add a comment (optional)…', cm_muro_si: 'Yes, post it',
            cm_muro_ok: '✅ It\'s on your wall.', cm_muro_fallo: 'I couldn\'t post it on your wall. Try again?',
            cm_persona_info: 'Choose who to send it to on remarket-db.', cm_persona_boton: 'Choose people',
            cm_aviso: 'Don\'t share bank details or pay outside remarket-db. Deals are between users; the site doesn\'t take part.',
            cm_otro: 'Want to share it somewhere else too?',
            cm_quieto: 'Shall I explain the options?', cm_si: 'Yes, please', cm_no: 'No, thanks',
            cm_explicacion: 'Three ways: by WhatsApp or another app (with your account), copy the link to paste anywhere, or post it on your wall.',
            cm_anuncio: 'your listing'
        }
    };
    for (var l in textos) { if (INSTITUCIONAL_TEXTOS[l]) Object.assign(INSTITUCIONAL_TEXTOS[l], textos[l]); }
    var t = function (k) { return Institucional.t(k); };

    var abrirVentana = PanelUsuario.abrirModalCompartirFB;   // ventana de siempre
    var estado = null;   // { caja, host, vigia, id, titulo, chips, espejo, timer, silenciado, dichos, ayudado }

    // Estilos de la sección (se inyectan una sola vez)
    function estilos() {
        if (document.getElementById('cm-estilo')) return;
        var s = document.createElement('style'); s.id = 'cm-estilo';
        s.textContent = '.cm-host>:not(.cm-caja){display:none!important}' +
            '.cm-caja{background:#fff;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,.08);padding:16px;width:100%;box-sizing:border-box}' +
            '.cm-cab{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}' +
            '.cm-volver,.cm-mute{border:0;background:#ede9fe;color:#5b21b6;border-radius:20px;padding:8px 14px;cursor:pointer;font-weight:600;font-size:13px}' +
            '.cm-mute{background:#f3f4f6;color:#4b5563;margin-left:auto;font-weight:500}' +
            '.cm-anuncio{display:flex;gap:12px;align-items:center;border:1px solid #E5E7EB;border-radius:12px;padding:10px;margin-bottom:12px}' +
            '.cm-anuncio img{width:56px;height:56px;object-fit:cover;border-radius:8px}.cm-anuncio b{font-size:15px;overflow-wrap:anywhere}' +
            '.cm-movil{display:none;background:#f3f4f6;border-radius:12px 12px 12px 2px;padding:10px 12px;font-size:14px;line-height:1.5;margin-bottom:12px}' +
            '@media (max-width:900px){.cm-movil{display:block}}' +
            '.cm-ops{display:grid;grid-template-columns:1fr;gap:8px;margin-bottom:12px}@media (min-width:520px){.cm-ops{grid-template-columns:1fr 1fr}}' +
            '.cm-op{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1.5px solid #D1D5DB;background:#fff;border-radius:12px;padding:12px;cursor:pointer;font:inherit}' +
            '.cm-op b{font-size:14px}.cm-op span{font-size:12px;color:#6b7280}.cm-op[aria-expanded=true]{border-color:#8B5CF6;background:#faf5ff}' +
            '.cm-bloque{border:1px solid #E5E7EB;border-radius:12px;padding:12px;margin-bottom:12px}' +
            '.cm-bloque textarea{width:100%;box-sizing:border-box;border:1px solid #D1D5DB;border-radius:8px;padding:8px;font:inherit;margin-bottom:8px}' +
            '.cm-btn{border:0;border-radius:10px;background:#7C3AED;color:#fff;font-weight:600;font-size:14px;padding:10px 16px;cursor:pointer}.cm-btn[disabled]{opacity:.6;cursor:wait}' +
            '.cm-link{border:0;background:none;color:#7C3AED;text-decoration:underline;cursor:pointer;font-size:13px;padding:6px 0}' +
            '.cm-aviso{background:#FEF3C7;color:#92400E;border-radius:8px;padding:9px 12px;font-size:12px;line-height:1.45}' +
            '.cm-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.cm-chips button{border:1.5px solid #8B5CF6;background:#fff;color:#6D28D9;border-radius:16px;padding:6px 12px;font-size:12px;cursor:pointer}';
        document.head.appendChild(s);
    }

    function el(tag, props, hijos) {
        var e = document.createElement(tag);
        for (var k in (props || {})) { if (k === 'class') e.className = props[k]; else e[k] = props[k]; }
        (hijos || []).forEach(function (h) { e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
        return e;
    }
    function con(k) { return t(k).replace('{t}', estado && estado.titulo ? '«' + estado.titulo + '»' : t('cm_anuncio')); }

    // El asistente habla: un globo (texto) y, si hay, botones redondos debajo. Solo deja los botones del último mensaje.
    function decir(clave, botones, extra) {
        if (!estado || estado.silenciado) return;
        var texto = typeof clave === 'string' && clave.indexOf('cm_') === 0 ? con(clave) : clave;
        var caja = UIController.elementos && UIController.elementos.assistantResponse;
        if (estado.chips && estado.chips.parentNode) estado.chips.parentNode.removeChild(estado.chips);
        estado.chips = null;
        estado.espejo.textContent = texto;
        if (caja) {
            UIController.mostrarRespuestaIA(texto);
            if (botones && botones.length) {
                var fila = el('div', { class: 'cm-chips' });
                botones.forEach(function (b) { fila.appendChild(el('button', { type: 'button', textContent: b[0], onclick: b[1] })); });
                caja.appendChild(fila); estado.chips = fila;
            }
            caja.scrollTop = caja.scrollHeight;
        }
        programarAyuda();
    }
    // Una sola ayuda breve si la persona se queda quieta; si dice que no, no insiste.
    function programarAyuda() {
        if (!estado) return;
        clearTimeout(estado.timer);
        if (estado.ayudado) return;
        estado.timer = setTimeout(function () {
            if (!estado || estado.ayudado || estado.silenciado) return;
            estado.ayudado = true;
            decir('cm_quieto', [[t('cm_si'), function () { decir('cm_explicacion'); }], [t('cm_no'), function () { quitarChips(); }]]);
        }, 30000);
    }
    function quitarChips() { if (estado && estado.chips && estado.chips.parentNode) estado.chips.parentNode.removeChild(estado.chips); if (estado) estado.chips = null; }
    // Primera vez: explicación completa. Después: confirmación corta.
    function unaVez(marca, claveLarga, claveCorta, botones) {
        if (estado.dichos[marca]) { if (claveCorta) decir(claveCorta, botones); return; }
        estado.dichos[marca] = true; decir(claveLarga, botones);
    }

    // Desde «Promocionar» la ventana muestra solo la promoción, sin las opciones de compartir
    function soloPromocion(si) {
        var modal = document.getElementById('modalCompartirFB');
        if (!modal) return;
        if (!document.getElementById('cmSoloPromo')) {
            var css = document.createElement('style');
            css.id = 'cmSoloPromo';
            css.textContent = '#modalCompartirFB.solo-promo .compartir-opciones>:not(#compartirOpcionMensaje){display:none!important}' +
                '#modalCompartirFB.solo-promo #compartirOpcionMensaje{grid-column:1/-1!important;grid-row:auto!important}' +
                '#modalCompartirFB.solo-promo .modal-fb{max-width:520px!important}';
            document.head.appendChild(css);
        }
        modal.classList.toggle('solo-promo', si);
        var titulo = modal.querySelector('h3');
        if (titulo) titulo.textContent = si ? t('cm_op_persona') : 'Compartir publicación';
        if (si) document.getElementById('compartirOpcionMensaje').classList.add('abierta');
    }

    function cerrar() {
        if (!estado) return;
        clearTimeout(estado.timer);
        if (estado.vigia) estado.vigia.disconnect();
        document.removeEventListener('click', alNavegar, true);
        quitarChips();
        estado.host.classList.remove('cm-host');
        if (estado.caja.parentNode) estado.caja.parentNode.removeChild(estado.caja);
        estado = null;
    }
    function alNavegar(ev) {
        var x = ev.target;
        if (!estado || !x || !x.closest) return;
        if (x.closest('.cm-caja')) return;
        if (x.closest('header button, header a, #userPanelLeft [onclick]')) cerrar();
    }

    function abrirSeccion(id, host) {
        estilos();
        if (estado) cerrar();
        var caja = el('div', { class: 'cm-caja' });
        estado = { caja: caja, host: host, id: id, titulo: '', chips: null, timer: null, silenciado: false, dichos: {}, ayudado: false, vigia: null };
        PanelUsuario._productoCompartiendo = id;
        var leer = function () { return { id: id, titulo: estado ? estado.titulo : '' }; };

        var volver = el('button', { type: 'button', class: 'cm-volver', textContent: t('cm_volver') });
        volver.onclick = cerrar;
        var mute = el('button', { type: 'button', class: 'cm-mute', textContent: t('cm_silenciar') });
        mute.onclick = function () {
            estado.silenciado = !estado.silenciado;
            mute.textContent = t(estado.silenciado ? 'cm_activar' : 'cm_silenciar');
            if (estado.silenciado) quitarChips(); else decir('cm_explicacion');
        };
        var tituloEl = el('b', { textContent: '' });
        var foto = el('img', { alt: '' }); foto.style.display = 'none';
        var anuncio = el('div', { class: 'cm-anuncio' }, [foto, el('div', {}, [el('div', { textContent: t('cm_titulo'), style: 'font-size:12px;color:#6b7280;' }), tituloEl])]);
        estado.espejo = el('div', { class: 'cm-movil' });

        // Bloques de cada opción
        var bloques = {};
        // Fuera de remarket-db
        var fila = window.filaCompartir ? window.filaCompartir(leer) : el('div');
        fila.addEventListener('click', function (ev) {
            if (ev.target.closest && ev.target.closest('button')) unaVez('fuera_ok', 'cm_fuera_ok', null);
        });
        var saber = el('button', { type: 'button', class: 'cm-link', textContent: t('cm_saber') });
        saber.onclick = function () { decir('cm_fuera_saber'); };
        bloques.fuera = el('div', { class: 'cm-bloque' }, [fila, saber]);
        // Copiar enlace
        var copiarBtn = el('button', { type: 'button', class: 'cm-btn', textContent: t('cm_enlace_boton') });
        copiarBtn.onclick = async function () {
            try {
                await PanelUsuario.copiarEnlaceCompartir();   // si el portapapeles falla, lanza error y cae al catch
                decir('cm_enlace_ok', [[t('cm_porque'), function () { decir('cm_enlace_porque'); }]]);
            } catch (e) { decir('cm_enlace_fallo'); }
        };
        bloques.enlace = el('div', { class: 'cm-bloque' }, [copiarBtn]);
        // En mi muro
        var coment = el('textarea', { rows: 2, placeholder: t('cm_muro_coment'), maxLength: 500 });
        var publicar = el('button', { type: 'button', class: 'cm-btn', textContent: t('cm_muro_si') });
        publicar.onclick = async function () {
            publicar.disabled = true;
            var ta = document.getElementById('compartirTexto'); if (ta) ta.value = coment.value;
            PanelUsuario._productoCompartiendo = id;
            var hecho = false;
            try {
                await PanelUsuario.confirmarCompartirFB();
                var r = await supabase.from('reposts').select('id').eq('usuario_id', usuarioActual.id).eq('producto_id', id).maybeSingle();
                hecho = !!(r && r.data);
            } catch (e) { hecho = false; }
            publicar.disabled = false;
            if (!estado) return;
            if (hecho) { var mi = estado; decir('cm_muro_ok'); setTimeout(function () { if (estado === mi) cerrar(); }, 1500); }
            else decir('cm_muro_fallo');
        };
        bloques.muro = el('div', { class: 'cm-bloque' }, [coment, publicar]);
        // A una persona (ventana de siempre, donde vive Promocionar)
        // Matriz de personas en el centro del muro (compartir-matriz.js). Si algo falta, queda el botón que abre la ventana de siempre.
        var matriz = null;
        if (typeof CompartirMatriz !== 'undefined' && CompartirMatriz.crear && typeof MotorBusquedaPersonasDatos !== 'undefined') {
            try {
                matriz = CompartirMatriz.crear({
                    id: id,
                    titulo: function () { return estado ? estado.titulo : ''; },
                    decir: function (texto, botones) { decir(texto, botones); },
                    alEnviado: function () { var mi = estado; setTimeout(function () { if (estado === mi) cerrar(); }, 1800); }
                });
            } catch (eMatriz) { matriz = null; }
        }
        if (matriz) {
            bloques.persona = el('div', { class: 'cm-bloque' }, [matriz.elemento]);
        } else {
            var persona = el('button', { type: 'button', class: 'cm-btn', textContent: t('cm_persona_boton') });
            persona.onclick = function () { var i = id; cerrar(); abrirVentana.call(PanelUsuario, i); soloPromocion(true); };
            bloques.persona = el('div', { class: 'cm-bloque' }, [persona]);
        }

        var ops = el('div', { class: 'cm-ops' });
        var opBtns = {};
        var infos = { fuera: ['cm_fuera_info', 'cm_fuera_info'], enlace: ['cm_enlace_info', 'cm_enlace_info'], muro: ['cm_muro_info', 'cm_muro_info'], persona: ['cm_persona_info', 'cm_persona_info'] };
        ['fuera', 'enlace', 'muro', 'persona'].forEach(function (k) {
            var b = el('button', { type: 'button', class: 'cm-op' }, [el('b', { textContent: t('cm_op_' + k) }), el('span', { textContent: t('cm_op_' + k + '_s') })]);
            b.setAttribute('aria-expanded', 'false');
            bloques[k].style.display = 'none';
            b.onclick = function () {
                Object.keys(bloques).forEach(function (o) { bloques[o].style.display = o === k ? 'block' : 'none'; });
                Array.prototype.forEach.call(ops.children, function (x) { x.setAttribute('aria-expanded', x === b ? 'true' : 'false'); });
                if (k === 'persona' && matriz) matriz.alMostrar();
                else unaVez('op_' + k, infos[k][0], infos[k][1],
                    k === 'fuera' ? [[t('cm_saber'), function () { decir('cm_fuera_saber'); }]] : null);
            };
            opBtns[k] = b;
            ops.appendChild(b);
        });
        var aviso = el('div', { class: 'cm-aviso', textContent: t('cm_aviso') });
        caja.append(el('div', { class: 'cm-cab' }, [volver, mute]), estado.espejo, anuncio, ops,
            bloques.fuera, bloques.enlace, bloques.muro, bloques.persona, aviso);
        host.classList.add('cm-host');
        host.prepend(caja);
        // Si cierran la sesión o salen del panel, la sección se va
        var panel = document.getElementById('userPanelView');
        if (panel) { estado.vigia = new MutationObserver(function () { if (!panel.classList.contains('active')) cerrar(); }); estado.vigia.observe(panel, { attributes: true, attributeFilter: ['class'] }); }
        document.addEventListener('click', alNavegar, true);
        setTimeout(function () {
            try {
                var barra = document.querySelector('header.navbar');
                var alto = barra ? barra.getBoundingClientRect().height : 0;
                window.scrollTo(0, Math.max(0, caja.getBoundingClientRect().top + window.pageYOffset - alto - 12));
            } catch (e) {}
        }, 100);

        function saludar() {
            decir('cm_hola', ['fuera', 'enlace', 'muro'].map(function (k) { return [t('cm_op_' + k), function () { opBtns[k].click(); }]; }));
        }
        // Datos del anuncio (título y primera foto) y saludo
        var miEstado = estado;
        supabase.from('productos').select('titulo,fotos').eq('id', id).maybeSingle().then(function (r) {
            var p = r && r.data;
            if (estado !== miEstado) return;
            if (p) {
                estado.titulo = p.titulo || '';
                tituloEl.textContent = estado.titulo;
                if (p.fotos && p.fotos.length) { foto.src = p.fotos[0]; foto.style.display = ''; }
            }
            saludar();
        }, function () { if (estado === miEstado) saludar(); });
    }

    PanelUsuario.abrirModalCompartirFB = function (productoId) {
        try {
            var panel = document.getElementById('userPanelView');
            var host = panel && panel.classList.contains('active') ? panel.querySelector('.user-panel-center') : null;
            if (typeof usuarioActual !== 'undefined' && usuarioActual && host && typeof UIController !== 'undefined' && UIController.mostrarRespuestaIA) {
                abrirSeccion(productoId, host);
                return;
            }
        } catch (e) {
            console.warn('remarket-db: no se pudo armar Compartir en el muro; se abre la ventana de siempre.', e);
            if (estado) cerrar();
        }
        soloPromocion(false);
        return abrirVentana.apply(this, arguments);
    };
})();
