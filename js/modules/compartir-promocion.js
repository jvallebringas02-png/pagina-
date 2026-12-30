// Compartir: promocionar por lugar y rubro. Va después de enlace-anuncio.js
(function () {
  var lugares = [], elegidos = {}, lista = [], total = 0, turno = 0, espera;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return PanelUsuario.escHtml(String(t || '')); };
  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
  var RUBROS = { 'Tecnología': 'tecnologia laptop celular', 'Hogar': 'hogar mueble', 'Ropa': 'ropa camisa zapato',
    'Deportes': 'deporte bicicleta', 'Vehículos': 'vehiculo carro auto moto', 'Agro': 'agro comida alimento receta',
    'Servicios': 'servicio', 'Libros': 'libro' };

  function montar() {
    var caja = $('compartirContenidoMensaje');
    if ($('promoCaja')) return;
    Array.prototype.forEach.call(caja.children, function (h) { h.style.display = 'none'; });
    var sel = function (id, t) { return '<label style="font-size:12px;">' + t + '<select id="' + id + '" class="form-input" style="width:100%;padding:6px;"></select></label>'; };
    var d = document.createElement('div');
    d.id = 'promoCaja';
    d.innerHTML = '<input id="promoAsistente" class="form-input" placeholder="¿A quién? Ej: comida en París, o un nombre" autocomplete="off">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0;">' +
      sel('promoPais', 'País') + sel('promoRegion', 'Región') + sel('promoCiudad', 'Ciudad') + sel('promoRubro', 'Rubro') + '</div>' +
      '<div id="promoFrase" aria-live="polite" style="font-size:13px;margin-bottom:6px;"></div>' +
      '<div id="promoLista" style="max-height:230px;overflow-y:auto;"></div>' +
      '<button type="button" id="promoMas" class="compartir-filtro-zona" style="display:none;">Ver más</button>' +
      '<button type="button" id="promoEnviar" class="btn-compartir" style="width:100%;margin-top:8px;"></button>';
    caja.appendChild(d);
    $('promoPais').onchange = function () { llenar(this.value, '', ''); buscar(); };
    $('promoRegion').onchange = function () { llenar($('promoPais').value, this.value, ''); buscar(); };
    $('promoCiudad').onchange = $('promoRubro').onchange = function () { buscar(); };
    $('promoAsistente').oninput = function () { clearTimeout(espera); espera = setTimeout(entender, 500); };
    $('promoMas').onclick = function () { buscar(true); };
    $('promoEnviar').onclick = enviar;
    $('promoLista').onclick = function (e) {
      var b = e.target.closest('[data-id]');
      if (!b) return;
      var id = b.getAttribute('data-id');
      if (elegidos[id]) delete elegidos[id]; else elegidos[id] = true;
      pintar();
    };
  }

  function opciones(id, valores, actual) {
    var unicos = valores.concat(actual ? [actual] : []).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort();
    $(id).innerHTML = '<option value="">Todos</option>' + unicos.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
    $(id).value = actual || '';
  }
  function llenar(pais, region, ciudad) {
    var dePais = lugares.filter(function (l) { return !pais || l.pais === pais; });
    var deRegion = dePais.filter(function (l) { return !region || l.region === region; });
    opciones('promoPais', lugares.map(function (l) { return l.pais; }), pais);
    opciones('promoRegion', dePais.map(function (l) { return l.region; }), region);
    opciones('promoCiudad', deRegion.map(function (l) { return l.ciudad; }), ciudad);
  }

  // Asistente por reglas: reconoce lugar y rubro; lo que sobra es el nombre
  function entender() {
    var resto = ' ' + norm($('promoAsistente').value) + ' ';
    var quitar = function (w) { w = norm(w); if (!w || resto.indexOf(' ' + w) < 0) return false; resto = resto.replace(new RegExp(' ' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|es)?(?= )'), ' '); return true; };
    var hallado = null;
    ['ciudad', 'region', 'pais'].some(function (n) {
      return lugares.some(function (l) { if (l[n] && quitar(l[n])) { hallado = { n: n, l: l }; return true; } return false; });
    });
    if (hallado) {
      var l = hallado.l, n = hallado.n;
      llenar(l.pais, n === 'pais' ? '' : l.region, n === 'ciudad' ? l.ciudad : '');
      quitar(l.pais);
    }
    Object.keys(RUBROS).forEach(function (r) {
      RUBROS[r].split(' ').forEach(function (p) { if (quitar(p)) $('promoRubro').value = r; });
    });
    resto = resto.replace(/\b(quiero|promocionar|enviar|mandar|compartir|mi|a|en|de|para|la|el|los|las|gente|personas)\b/g, ' ').replace(/\s+/g, ' ').trim();
    buscar(false, resto);
  }

  var nombreActual = '';
  async function buscar(mas, nombre) {
    var mio = ++turno;
    if (nombre !== undefined) nombreActual = nombre;
    if (!mas) { lista = []; elegidos = {}; total = 0; }
    $('promoFrase').textContent = 'Buscando...';
    var r = await supabase.rpc('buscar_para_promocionar', { p_pais: $('promoPais').value, p_region: $('promoRegion').value,
      p_ciudad: $('promoCiudad').value, p_rubro: $('promoRubro').value, p_nombre: nombreActual, p_offset: lista.length });
    if (mio !== turno) return;
    if (r.error) { $('promoFrase').textContent = 'No se pudo buscar: ' + r.error.message; return; }
    lista = lista.concat(r.data);
    if (r.data.length) total = Number(r.data[0].total);
    pintar();
  }

  function pintar() {
    var n = Object.keys(elegidos).length;
    $('promoFrase').textContent = total ? 'Encontré ' + total + (total === 1 ? ' persona.' : ' personas.') + ' Toca a quién enviar.'
      : 'No hay nadie con esa búsqueda. Prueba "Todos" en ciudad, región o rubro.';
    $('promoLista').innerHTML = lista.map(function (p) {
      var on = elegidos[p.id];
      return '<button type="button" data-id="' + esc(p.id) + '" aria-pressed="' + !!on + '" style="display:flex;width:100%;gap:8px;align-items:center;text-align:left;padding:8px;margin-bottom:4px;border-radius:8px;border:1px solid ' + (on ? '#7C3AED;background:#EDE9FE;color:#1F2937' : '#ddd;background:transparent') + ';">' +
        '<span style="flex:1;"><b>' + esc(p.nombre) + '</b><br><small>' + esc(p.ciudad) + '</small></span><span>' + (on ? '✅' : '○') + '</span></button>';
    }).join('');
    $('promoMas').style.display = lista.length < total ? '' : 'none';
    $('promoEnviar').disabled = !n;
    $('promoEnviar').textContent = n ? '📣 Promocionar a ' + n + (n === 1 ? ' persona' : ' personas') : 'Elige a alguien';
  }

  async function enviar() {
    var ids = Object.keys(elegidos), pid = PanelUsuario._productoCompartiendo;
    if (!ids.length || !pid) return;
    $('promoEnviar').disabled = true;
    var texto = '📣 Te recomiendo esta publicación: "' + $('compartirPreviewTitulo').textContent.slice(0, 120) + '" ' +
      location.origin + location.pathname + '?producto=' + pid;
    var r = await supabase.rpc('promocionar', { p_ids: ids, p_texto: texto });
    if (r.error || r.data !== 'OK') {
      $('promoFrase').textContent = r.data === 'LIMITE' ? 'Ya usaste tus promociones de este periodo.' : 'No se pudo enviar. ' + (r.error ? r.error.message : r.data);
      $('promoEnviar').disabled = false;
      return;
    }
    PanelUsuario.mostrarToast('✅ Promoción enviada');
    PanelUsuario.cerrarModalCompartir();
  }

  var abrirAntes = PanelUsuario.abrirModalCompartirFB;
  PanelUsuario.abrirModalCompartirFB = async function (productoId) {
    abrirAntes.call(this, productoId);
    if (!usuarioActual) return;
    montar();
    var etiqueta = $('compartirOpcionMensaje').querySelector('.compartir-opcion-label');
    etiqueta.textContent = 'Promocionar en remarket-db';
    $('promoAsistente').value = ''; nombreActual = '';
    $('promoRubro').innerHTML = '<option value="">Todos</option>' + Object.keys(RUBROS).map(function (k) { return '<option>' + k + '</option>'; }).join('');
    var r = await supabase.rpc('lugares_promocion');
    lugares = r.data || [];
    var region = '';
    if (usuarioActual.localidad_id) {
      var loc = await supabase.from('localidades').select('nombre, region').eq('id', usuarioActual.localidad_id).maybeSingle();
      region = (loc.data && loc.data.region) || '';
    }
    llenar(usuarioActual.pais || '', region, usuarioActual.ciudad || '');
    buscar();
  };

  // Casilla de consentimiento en Configuración
  var configAntes = PanelUsuario.abrirModalConfiguracion;
  PanelUsuario.abrirModalConfiguracion = async function (modo) {
    configAntes.call(this, modo);
    if (!usuarioActual) return;
    if (!$('configPublicidad')) {
      var l = document.createElement('label');
      l.style.cssText = 'display:flex;gap:8px;margin-bottom:20px;font-size:14px;';
      l.innerHTML = '<input type="checkbox" id="configPublicidad"> 📣 Acepto recibir publicidad de otros usuarios por mensajes en la página';
      $('configInteresesGrid').after(l);
      $('configPublicidad').onchange = async function () {
        var c = this;
        var g = await supabase.from('publicidad_acepta').upsert({ usuario_id: usuarioActual.id, acepta: c.checked, fecha: new Date().toISOString() });
        if (g.error) { c.checked = !c.checked; PanelUsuario.mostrarToast('No se pudo guardar'); }
        else PanelUsuario.mostrarToast(c.checked ? '✅ Recibirás publicidad' : '✅ Ya no recibirás publicidad');
      };
    }
    var a = await supabase.from('publicidad_acepta').select('acepta').eq('usuario_id', usuarioActual.id).maybeSingle();
    $('configPublicidad').checked = !!(a.data && a.data.acepta);
  };
})();
