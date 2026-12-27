// ============================================
// Medios de contacto de la persona (cambio 1: Configuración + resumen en Publicar).
// Guarda en la tabla `contactos` (una fila por persona, máximo 5 medios). La base vuelve a validar
// el formato (medios_validos), así que estas reglas deben coincidir con las del SQL.
// El botón "Contactar vendedor" que muestra estos medios al comprador es el cambio 3 (aún no hecho).
// ============================================
var ContactosPagina = {
    MAX: 5,
    TIPOS: [
        { tipo: 'whatsapp',  icono: '💬', nombre: 'WhatsApp',  ph: '+51987654321',  patron: /^\+?[0-9]{7,15}$/,          numerico: true, ayuda: 'solo números, de 7 a 15 (puede empezar con +)' },
        { tipo: 'telefono',  icono: '📞', nombre: 'Teléfono',  ph: '+51987654321',  patron: /^\+?[0-9]{7,15}$/,          numerico: true, ayuda: 'solo números, de 7 a 15 (puede empezar con +)' },
        { tipo: 'correo',    icono: '✉️', nombre: 'Correo',    ph: 'tu@correo.com', patron: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, max: 120,      ayuda: 'un correo válido' },
        { tipo: 'telegram',  icono: '✈️', nombre: 'Telegram',  ph: 'tu_usuario',    patron: /^[A-Za-z0-9_]{5,32}$/,      usuario: true,  ayuda: 'tu usuario, de 5 a 32 letras, números o _' },
        { tipo: 'facebook',  icono: '👍', nombre: 'Facebook',  ph: 'tu.usuario',    patron: /^[A-Za-z0-9.]{5,50}$/,      usuario: true,  ayuda: 'tu usuario, de 5 a 50 letras, números o punto' },
        { tipo: 'instagram', icono: '📷', nombre: 'Instagram', ph: 'tu_usuario',    patron: /^[A-Za-z0-9._]{1,30}$/,     usuario: true,  ayuda: 'tu usuario, hasta 30 letras, números, punto o _' },
        { tipo: 'tiktok',    icono: '🎵', nombre: 'TikTok',    ph: 'tu_usuario',    patron: /^[A-Za-z0-9._]{2,24}$/,     usuario: true,  ayuda: 'tu usuario, de 2 a 24 letras, números, punto o _' }
    ],
    _ultimos: null,

    definicion: function(tipo) { return this.TIPOS.filter(function(d) { return d.tipo === tipo; })[0] || null; },
    normalizar: function(def, texto) {
        var v = String(texto == null ? '' : texto).trim();
        if (def.numerico) v = v.replace(/[\s\-().]/g, '');
        else if (def.usuario) v = v.replace(/^@/, '');
        return v;
    },
    validar: function(def, valor) {
        if (def.max && valor.length > def.max) return false;
        return def.patron.test(valor);
    },

    _el: function(tag, props, hijos) {
        var e = document.createElement(tag);
        for (var k in (props || {})) { if (k === 'class') e.className = props[k]; else e[k] = props[k]; }
        (hijos || []).forEach(function(h) { e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
        return e;
    },
    _uid: async function() {
        var r = await supabase.auth.getUser();
        return r && r.data && r.data.user ? r.data.user.id : null;
    },
    _cargar: async function() {
        try {
            var uid = await this._uid();
            if (!uid) return [];
            var r = await supabase.from('contactos').select('medios').eq('usuario_id', uid).maybeSingle();
            if (r.error) throw r.error;
            this._ultimos = (r.data && Array.isArray(r.data.medios)) ? r.data.medios : [];
        } catch (e) {
            console.warn('remarket-db: no se pudieron leer los medios de contacto.', e);
            return this._ultimos || [];
        }
        return this._ultimos;
    },

    // ---------- Configuración ----------
    montarEnConfiguracion: async function() {
        var cont = document.getElementById('configContactoBloque');
        if (!cont) return;
        if (!cont.firstChild) this._armarFormulario(cont);
        this._rellenar(await this._cargar());
    },
    _armarFormulario: function(cont) {
        var self = this, e = this._el.bind(this);
        cont.appendChild(e('label', { class: 'form-label', textContent: '📞 ¿Cómo quieres que te contacten?' }));
        cont.appendChild(e('p', { class: 'contacto-nota', textContent: 'Los verán solo usuarios registrados. Máximo ' + this.MAX + ' medios, además del chat.' }));
        cont.appendChild(e('div', { class: 'contacto-fila contacto-fila-chat' }, [e('span', { textContent: '💬 Chat de la página (siempre activo)' })]));
        this.TIPOS.forEach(function(d) {
            var cb = e('input', { type: 'checkbox', id: 'contacto_cb_' + d.tipo });
            var inp = e('input', { type: 'text', id: 'contacto_in_' + d.tipo, class: 'form-input', placeholder: d.ph, maxLength: 120, disabled: true });
            cb.addEventListener('change', function() { inp.disabled = !cb.checked; self._limitar(); });
            cont.appendChild(e('div', { class: 'contacto-fila' }, [
                e('label', { class: 'contacto-etiqueta' }, [cb, e('span', { textContent: d.icono + ' ' + d.nombre })]), inp
            ]));
        });
        cont.appendChild(e('div', { id: 'configContactoAlert', class: 'alert', style: 'display:none;margin-top:8px;' }));
        var btn = e('button', { type: 'button', class: 'btn-auth btn-auth-primary contacto-guardar', textContent: 'Guardar contacto' });
        btn.addEventListener('click', function() { self.guardar(); });
        cont.appendChild(btn);
    },
    _limitar: function() {
        var self = this, marcados = this.TIPOS.filter(function(d) { return document.getElementById('contacto_cb_' + d.tipo).checked; }).length;
        this.TIPOS.forEach(function(d) {
            var cb = document.getElementById('contacto_cb_' + d.tipo);
            if (!cb.checked) cb.disabled = marcados >= self.MAX;
        });
    },
    _rellenar: function(medios) {
        var self = this;
        this.TIPOS.forEach(function(d) {
            var cb = document.getElementById('contacto_cb_' + d.tipo), inp = document.getElementById('contacto_in_' + d.tipo);
            var m = (medios || []).filter(function(x) { return x && x.tipo === d.tipo; })[0];
            cb.checked = !!m; inp.disabled = !m; inp.value = m ? m.valor : '';
        });
        this._limitar();
    },
    _aviso: function(texto, ok) {
        var a = document.getElementById('configContactoAlert');
        if (!a) return;
        a.textContent = texto; a.className = 'alert ' + (ok ? 'alert-success' : 'alert-error'); a.style.display = 'block';
    },
    guardar: async function() {
        var medios = [];
        for (var i = 0; i < this.TIPOS.length; i++) {
            var d = this.TIPOS[i];
            if (!document.getElementById('contacto_cb_' + d.tipo).checked) continue;
            var valor = this.normalizar(d, document.getElementById('contacto_in_' + d.tipo).value);
            if (!this.validar(d, valor)) { this._aviso(d.nombre + ': revisa el dato (' + d.ayuda + ').', false); return; }
            medios.push({ tipo: d.tipo, valor: valor });
        }
        try {
            var uid = await this._uid();
            if (!uid) { this._aviso('Inicia sesión para guardar.', false); return; }
            var r = await supabase.from('contactos').upsert({ usuario_id: uid, medios: medios, actualizado_en: new Date().toISOString() });
            if (r.error) throw r.error;
            this._ultimos = medios;
            this._aviso('✅ Contacto guardado.', true);
            this.actualizarResumen();
        } catch (e) {
            console.warn('remarket-db: no se pudo guardar el contacto.', e);
            this._aviso('No se pudo guardar. Intenta de nuevo.', false);
        }
    },

    // ---------- Publicar: resumen (el medio se guarda por persona, no por anuncio) ----------
    actualizarResumen: async function() {
        var cont = document.getElementById('pubContactoResumen');
        if (!cont) return;
        var medios = this._ultimos || await this._cargar();
        var self = this, nombres = ['Chat de la página'];
        (medios || []).forEach(function(m) { var d = self.definicion(m.tipo); if (d) nombres.push(d.nombre); });
        cont.textContent = '';
        cont.appendChild(this._el('strong', { textContent: '📞 Cómo te contactarán: ' }));
        cont.appendChild(document.createTextNode(nombres.join(', ') + '. '));
        var b = this._el('button', { type: 'button', class: 'contacto-enlace', textContent: 'Cambiar en Configuración' });
        b.addEventListener('click', function() { if (typeof PanelUsuario !== 'undefined') PanelUsuario.abrirModalConfiguracion(); });
        cont.appendChild(b);
    }
};

// Engancha sin tocar los archivos del panel (mismo patrón que enlace-anuncio.js).
(function() {
    if (typeof PanelUsuario === 'undefined') return;
    function envolver(nombre, despues) {
        var orig = PanelUsuario[nombre];
        if (typeof orig !== 'function') return;
        PanelUsuario[nombre] = function() {
            var r = orig.apply(this, arguments);
            try { despues(); } catch (e) { console.warn('remarket-db: contactos', e); }
            return r;
        };
    }
    envolver('abrirModalConfiguracion', function() { ContactosPagina.montarEnConfiguracion(); });
    envolver('abrirModalPublicar', function() { ContactosPagina.actualizarResumen(); });
})();
