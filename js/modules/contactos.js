// ============================================
// Medios de contacto de la persona. El mismo selector aparece en Configuración (ctx 'cfg') y dentro de
// Publicar (ctx 'pub'), para no salir de la pantalla. Guarda en la tabla `contactos` (una fila por
// persona, máximo 5 medios, se aplica a todos sus anuncios). La base vuelve a validar el formato
// (medios_validos), así que estas reglas deben coincidir con las del SQL.
// ============================================
var ContactosPagina = {
  MAX: 5,
  CONTENEDORES: { cfg: 'configContactoBloque', pub: 'pubContactoBloque' },
  TIPOS: [
    { tipo: 'whatsapp', icono: '💬', nombre: 'WhatsApp', ph: '+51987654321', patron: /^\+?[0-9]{7,15}$/, numerico: true, ayuda: 'solo números, de 7 a 15 (puede empezar con +)' },
    { tipo: 'telefono', icono: '📞', nombre: 'Teléfono', ph: '+51987654321', patron: /^\+?[0-9]{7,15}$/, numerico: true, ayuda: 'solo números, de 7 a 15 (puede empezar con +)' },
    { tipo: 'correo', icono: '✉️', nombre: 'Correo', ph: 'tu@correo.com', patron: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/, max: 120, ayuda: 'un correo normal, con letras sin tildes ni ñ (ej: nombre@correo.com)' },
    { tipo: 'telegram', icono: '✈️', nombre: 'Telegram', ph: 'tu_usuario', patron: /^[A-Za-z0-9_]{5,32}$/, usuario: true, ayuda: 'tu usuario, de 5 a 32 letras, números o _' },
    { tipo: 'facebook', icono: '👍', nombre: 'Facebook', ph: 'tu.usuario', patron: /^[A-Za-z0-9.]{5,50}$/, usuario: true, ayuda: 'tu usuario, de 5 a 50 letras, números o punto' },
    { tipo: 'instagram', icono: '📷', nombre: 'Instagram', ph: 'tu_usuario', patron: /^[A-Za-z0-9._]{1,30}$/, usuario: true, ayuda: 'tu usuario, hasta 30 letras, números, punto o _' },
    { tipo: 'tiktok', icono: '🎵', nombre: 'TikTok', ph: 'tu_usuario', patron: /^[A-Za-z0-9._]{2,24}$/, usuario: true, ayuda: 'tu usuario, de 2 a 24 letras, números, punto o _' }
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
    for (var k in (props || {})) {
      if (k === 'class') e.className = props[k];
      else if (k === 'textContent') e.textContent = props[k];
      else e.setAttribute(k, props[k]);
    }
    (hijos || []).forEach(function(h) {
      e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return e;
  },
  _id: function(parte, ctx, tipo) { return 'contacto_' + parte + '_' + ctx + (tipo ? '_' + tipo : ''); },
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

  _contenedor: function(ctx) {
    var id = this.CONTENEDORES[ctx], cont = document.getElementById(id);
    if (cont || ctx !== 'pub') return cont;
    cont = document.getElementById('pubContactoResumen');
    if (cont) { cont.id = id; cont.textContent = ''; return cont; }
    var cols = document.querySelectorAll('#modalPublicar .pub-col');
    if (!cols.length) return null;
    cont = this._el('div', { id: id });
    cols[cols.length - 1].appendChild(cont);
    return cont;
  },
  montar: async function(ctx) {
    var cont = this._contenedor(ctx);
    if (!cont) return;
    if (!cont.firstChild) this._armarFormulario(cont, ctx);
    this._rellenar(ctx, await this._cargar());
    if (ctx === 'pub') { this._actualizarResumen(ctx); this._plegar(ctx, true); }
  },
  _armarFormulario: function(cont, ctx) {
    var self = this, e = this._el.bind(this);
    cont.classList.add('contacto-bloque');
    var plegable = ctx === 'pub';
    var cuerpo = cont;
    if (plegable) {
      cuerpo = e('div', { class: 'contacto-cuerpo', id: this._id('cuerpo', ctx), style: 'display:none;' });
      var tg = e('button', { type: 'button', class: 'contacto-boton', id: this._id('toggle', ctx), textContent: 'Cambiar' });
      tg.addEventListener('click', function() { self._plegar(ctx, cuerpo.style.display !== 'none'); });
      cont.appendChild(e('div', { class: 'contacto-resumen' }, [e('span', { id: this._id('resumen', ctx) }), tg]));
      cont.appendChild(cuerpo);
    } else {
      cont.appendChild(e('label', { class: 'form-label', textContent: '📞 ¿Cómo quieres que te contacten?' }));
    }
    cuerpo.appendChild(e('p', { class: 'contacto-nota', textContent: 'Los verán solo usuarios registrados y se aplican a todos tus anuncios. Máximo ' + this.MAX + ' medios, además del chat.' }));
    if (!plegable) cuerpo.appendChild(e('div', { class: 'contacto-fila contacto-fila-chat' }, [e('span', { textContent: '💬 Chat de la página (siempre activo)' })]));
    var chips = e('div', { class: 'contacto-chips' }), datos = e('div', { class: 'contacto-datos' });
    this.TIPOS.forEach(function(d) {
      var cb = e('input', { type: 'checkbox', id: self._id('cb', ctx, d.tipo) });
      var inp = e('input', { type: 'text', id: self._id('in', ctx, d.tipo), class: 'form-input', placeholder: d.ph, maxLength: '120', disabled: 'true' });
      var fila = e('div', { class: 'contacto-dato', id: self._id('fila', ctx, d.tipo) }, [e('span', { class: 'contacto-dato-nombre', textContent: d.icono + ' ' + d.nombre }), inp]);
      cb.addEventListener('change', function() {
        inp.disabled = !cb.checked; fila.style.display = cb.checked ? 'flex' : 'none';
        if (cb.checked) inp.focus();
        self._limitar(ctx);
      });
      chips.appendChild(e('label', { class: 'contacto-chip' }, [cb, e('span', { textContent: d.icono + ' ' + d.nombre })]));
      datos.appendChild(fila);
    });
    cuerpo.appendChild(chips); cuerpo.appendChild(datos);
    cuerpo.appendChild(e('div', { id: this._id('alert', ctx), class: 'alert', style: 'display:none;margin-top:8px;' }));
    var btn = e('button', { type: 'button', class: 'btn-auth btn-auth-primary contacto-guardar', textContent: 'Guardar contacto' });
    btn.addEventListener('click', function() { self.guardar(ctx); });
    cuerpo.appendChild(btn);
  },
  _plegar: function(ctx, cerrar) {
    var cuerpo = document.getElementById(this._id('cuerpo', ctx));
    if (!cuerpo) return;
    cuerpo.style.display = cerrar ? 'none' : 'block';
    this._pintarBoton(ctx);
  },
  _pintarBoton: function(ctx) {
    var cuerpo = document.getElementById(this._id('cuerpo', ctx)), tg = document.getElementById(this._id('toggle', ctx));
    if (!cuerpo || !tg) return;
    var abierto = cuerpo.style.display === 'block', sinMedios = !(this._ultimos || []).length;
    tg.textContent = abierto ? 'Cerrar' : (sinMedios ? '+ Agregar WhatsApp u otros medios' : 'Cambiar');
    tg.className = 'contacto-boton' + (abierto || !sinMedios ? ' contacto-secundario' : ' contacto-llamativo');
  },
  _actualizarResumen: function(ctx, extra) {
    var el = document.getElementById(this._id('resumen', ctx)), self = this;
    if (!el) return;
    var medios = this._ultimos || [], nombres = ['Chat de la página'];
    medios.forEach(function(m) { var d = self.definicion(m.tipo); if (d) nombres.push(d.nombre); });
    el.textContent = medios.length
      ? '📞 Te contactarán por: ' + nombres.join(', ') + (extra ? ' · ' + extra : '')
      : '📞 Hoy solo te contactan por el chat';
    if (el.parentNode) el.parentNode.classList.toggle('contacto-resumen-vacio', !medios.length);
    this._pintarBoton(ctx);
  },
  _construido: function(ctx) { var c = document.getElementById(this.CONTENEDORES[ctx]); return !!(c && c.firstChild); },
  _limitar: function(ctx) {
    var self = this, marcados = this.TIPOS.filter(function(d) { return document.getElementById(self._id('cb', ctx, d.tipo)).checked; }).length;
    this.TIPOS.forEach(function(d) {
      var cb = document.getElementById(self._id('cb', ctx, d.tipo));
      if (!cb.checked) cb.disabled = marcados >= self.MAX;
    });
  },
  _rellenar: function(ctx, medios) {
    var self = this;
    this.TIPOS.forEach(function(d) {
      var cb = document.getElementById(self._id('cb', ctx, d.tipo)), inp = document.getElementById(self._id('in', ctx, d.tipo));
      var m = (medios || []).filter(function(x) { return x && x.tipo === d.tipo; })[0];
      cb.checked = !!m; inp.disabled = !m; inp.value = m ? m.valor : '';
      document.getElementById(self._id('fila', ctx, d.tipo)).style.display = m ? 'flex' : 'none';
    });
    this._limitar(ctx);
  },
  _aviso: function(ctx, texto, ok) {
    var a = document.getElementById(this._id('alert', ctx));
    if (!a) return;
    a.textContent = texto; a.className = 'alert ' + (ok ? 'alert-success' : 'alert-error'); a.style.display = 'block';
  },
  guardar: async function(ctx) {
    var medios = [];
    for (var i = 0; i < this.TIPOS.length; i++) {
      var d = this.TIPOS[i];
      if (!document.getElementById(this._id('cb', ctx, d.tipo)).checked) continue;
      var valor = this.normalizar(d, document.getElementById(this._id('in', ctx, d.tipo)).value);
      if (!this.validar(d, valor)) { this._aviso(ctx, d.nombre + ': revisa el dato (' + d.ayuda + ').', false); return false; }
      medios.push({ tipo: d.tipo, valor: valor });
    }
    try {
      var uid = await this._uid();
      if (!uid) { this._aviso(ctx, 'Inicia sesión para guardar.', false); return false; }
      var r = await supabase.from('contactos').upsert({ usuario_id: uid, medios: medios, actualizado_en: new Date().toISOString() });
      if (r.error) throw r.error;
      this._ultimos = medios;
      this._aviso(ctx, '✅ Contacto guardado.', true);
      var otro = ctx === 'cfg' ? 'pub' : 'cfg';
      if (this._construido(otro)) this._rellenar(otro, medios);
      if (otro === 'pub') this._actualizarResumen('pub');
      if (ctx === 'pub') { this._actualizarResumen('pub', '✅ guardado'); this._plegar('pub', true); }
      return true;
    } catch (e) {
      console.warn('remarket-db: no se pudo guardar el contacto.', e);
      this._aviso(ctx, 'No se pudo guardar. Intenta de nuevo.', false);
      return false;
    }
  },

  // ---------- Ventana "Contactar" (Cambio 3) ----------
  urlMedio: function(tipo, valor) {
    var v = String(valor == null ? '' : valor).trim();
    if (!v) return null;
    if (tipo === 'whatsapp') return 'https://wa.me/' + v.replace(/[^0-9]/g, '');
    if (tipo === 'telefono') return 'tel:' + v.replace(/[^0-9+]/g, '');
    if (tipo === 'correo') return 'mailto:' + v;
    if (tipo === 'telegram') return 'https://t.me/' + encodeURIComponent(v.replace(/^@/, ''));
    if (tipo === 'facebook') return 'https://facebook.com/' + encodeURIComponent(v.replace(/^@/, ''));
    if (tipo === 'instagram') return 'https://instagram.com/' + encodeURIComponent(v.replace(/^@/, ''));
    if (tipo === 'tiktok') return 'https://www.tiktok.com/@' + encodeURIComponent(v.replace(/^@/, ''));
    return null;
  },
  cerrarContactar: function() {
    var modal = document.getElementById('modalContactarVendedor');
    if (modal) modal.remove();
  },
  _crearModalContactar: function(titulo) {
    this.cerrarContactar();
    var self = this, e = this._el.bind(this);
    var overlay = e('div', { id: 'modalContactarVendedor', class: 'contacto-modal-overlay', role: 'dialog', 'aria-modal': 'true' });
    var caja = e('div', { class: 'contacto-modal-caja' });
    var btnCerrar = e('button', { type: 'button', class: 'contacto-modal-cerrar', textContent: '✕', 'aria-label': 'Cerrar' });
    btnCerrar.addEventListener('click', function() { self.cerrarContactar(); });
    overlay.addEventListener('click', function(ev) { if (ev.target === overlay) self.cerrarContactar(); });
    var cuerpo = e('div', { class: 'contacto-modal-cuerpo' });
    caja.appendChild(e('div', { class: 'contacto-modal-cabecera' }, [
      e('h3', { class: 'contacto-modal-titulo', textContent: titulo }),
      btnCerrar
    ]));
    caja.appendChild(cuerpo);
    overlay.appendChild(caja);
    document.body.appendChild(overlay);
    return cuerpo;
  },
  abrirContactar: async function(usuarioId, nombreVendedor, productoId) {
    var self = this, e = this._el.bind(this);
    var titulo = nombreVendedor ? 'Contactar a ' + nombreVendedor : 'Contactar';
    var cuerpo = this._crearModalContactar(titulo);

    var uidActual = null;
    try { uidActual = await this._uid(); } catch (err) {}
    if (!uidActual) {
      cuerpo.appendChild(e('p', { class: 'contacto-nota', textContent: 'Inicia sesión para ver los medios de contacto del vendedor.' }));
      return;
    }

    if (typeof PanelUsuario !== 'undefined' && typeof PanelUsuario.iniciarConversacionDirecta === 'function') {
      var btnChat = e('button', { type: 'button', class: 'btn-auth btn-auth-primary contacto-modal-btn-chat', textContent: '💬 Enviar mensaje por el chat' });
      btnChat.addEventListener('click', function() {
        self.cerrarContactar();
        PanelUsuario.iniciarConversacionDirecta(usuarioId, nombreVendedor || '', productoId || null);
      });
      cuerpo.appendChild(btnChat);
    }

    var estado = e('p', { class: 'contacto-nota', textContent: 'Cargando otros medios…' });
    cuerpo.appendChild(estado);

    try {
      var r = await supabase.from('contactos').select('medios').eq('usuario_id', usuarioId).maybeSingle();
      if (r.error) throw r.error;
      var medios = (r.data && Array.isArray(r.data.medios)) ? r.data.medios : [];
      estado.remove();

      if (!medios.length) {
        cuerpo.appendChild(e('p', { class: 'contacto-nota', textContent: 'Esta persona solo recibe mensajes por el chat de la página.' }));
        return;
      }

      var lista = e('div', { class: 'contacto-modal-lista' });
      medios.forEach(function(m) {
        var def = self.definicion(m.tipo);
        if (!def || !m.valor) return;
        var url = self.urlMedio(m.tipo, m.valor);
        var enlace = e('a', { class: 'contacto-modal-item-link', href: url || '#', textContent: def.icono + ' ' + def.nombre + ': ' + m.valor });
        if (m.tipo !== 'telefono' && m.tipo !== 'correo') {
          enlace.target = '_blank';
          enlace.rel = 'noopener noreferrer';
        }
        var btnCopiar = e('button', { type: 'button', class: 'contacto-modal-copiar', textContent: 'Copiar' });
        btnCopiar.addEventListener('click', function() {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(m.valor).then(function() {
              btnCopiar.textContent = '✓ Copiado';
              setTimeout(function() { btnCopiar.textContent = 'Copiar'; }, 1800);
            });
          }
        });
        lista.appendChild(e('div', { class: 'contacto-modal-item' }, [enlace, btnCopiar]));
      });
      cuerpo.appendChild(lista);
    } catch (err) {
      console.warn('remarket-db: no se pudieron cargar los contactos del vendedor.', err);
      estado.textContent = 'No se pudieron cargar los otros medios. Intenta con el chat.';
    }
  }
};

(function() {
  if (typeof PanelUsuario === 'undefined') return;
  function envolver(nombre, ctx) {
    var orig = PanelUsuario[nombre];
    if (typeof orig !== 'function') return;
    PanelUsuario[nombre] = function() {
      var r = orig.apply(this, arguments);
      try { ContactosPagina.montar(ctx).catch(function(e) { console.warn('remarket-db: contactos', e); }); } catch (e) { console.warn('remarket-db: contactos', e); }
      return r;
    };
  }
  (function() {
    var orig = PanelUsuario.mostrarVistaPreviaPublicacion;
    if (typeof orig !== 'function') return;
    PanelUsuario.mostrarVistaPreviaPublicacion = function() {
      var cuerpo = document.getElementById('contacto_cuerpo_pub'), yo = this, args = arguments;
      if (!cuerpo || cuerpo.style.display !== 'block') return orig.apply(yo, args);
      return ContactosPagina.guardar('pub').then(function(ok) { if (ok) return orig.apply(yo, args); });
    };
  })();
  envolver('abrirModalConfiguracion', 'cfg');
  envolver('abrirModalPublicar', 'pub');
})();

document.addEventListener('keydown', function(ev) {
  if (ev.key === 'Escape' && document.getElementById('modalContactarVendedor')) {
    ContactosPagina.cerrarContactar();
  }
});