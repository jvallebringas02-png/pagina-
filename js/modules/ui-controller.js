// Función global (no un método) a propósito: Paginador llama a renderizarTarjetaArticulo y a
// renderizarItemResultado con itemsPagina.map(e.renderFn), lo cual las desconecta de UIController
// -- "this" adentro de esas funciones ya NO es UIController en ese caso. Si escHtml fuera
// this.escHtml, esa llamada rompía con "this.escHtml is not a function" y no se pintaba nada
// (justo el bug que pasó: aparecía el banner y el conteo, pero ninguna tarjeta).
function escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
// Igual que escHtml, pero también escapa números (escHtml(0) devuelve '') y deja '' si no hay valor.
// Úsala para precio, id, icono y cualquier dato de la base que se pegue dentro de HTML.
function escVal(v) {
    return (v === null || v === undefined) ? '' : escHtml(String(v));
}

var UIController = {
    elementos: {},
    // Se pone en true justo cuando se muestra un formulario real en el muro (contacto,
    // reclamos, etc.) y en false en cualquier otra vista. Sirve para que una respuesta
    // puramente conversacional de la IA (accion: null, ej. una aclaración sobre cómo llenar
    // el formulario) no cierre por accidente un formulario que el usuario tenía a medio llenar.
    formularioAbierto: false,
    // Los números de página ("← Anterior | 1 | 2 | Siguiente") viven en un elemento aparte
    // (#paginacionBusqueda), fuera del bloque de contenido que arma cada vista. Antes, vistas
    // como "Quiénes somos" o el formulario de contacto no lo limpiaban, así que si justo antes
    // habías hecho una búsqueda con varias páginas, esos botones se quedaban pegados en pantalla
    // debajo de contenido que ya no tenía nada que ver con ellos.
    limpiarPaginacionVieja: function() {
        var pc = document.getElementById('paginacionBusqueda');
        if (pc) pc.innerHTML = '';
    },
    init: function() { this.elementos = { assistantResponse: document.getElementById('assistantResponse'), searchResultsContainer: document.getElementById('searchResultsContainer'), searchResultsContent: document.getElementById('searchResultsContent'), articulosContainer: document.getElementById('articulosContainer'), catalogContainer: document.getElementById('catalogContainer'), contentTitle: document.getElementById('contentTitle'), searchBreadcrumb: document.getElementById('searchBreadcrumb'), searchQuery: document.getElementById('searchQuery'), resultCount: document.getElementById('resultCount'), modal: document.getElementById('articuloModal'), qrModal: document.getElementById('qrModal') }; },
    mostrarRespuestaIA: function(texto, tipo) { tipo = tipo || 'assistant'; var limpio = texto.replace(/\[ACCION:[^\]]+\]/g, '').trim(); var div = document.createElement('div'); div.className = 'chat-message ' + tipo; div.innerHTML = escHtml(limpio).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); this.elementos.assistantResponse.appendChild(div);
        // Antes esto saltaba siempre al fondo de TODA la caja (scrollHeight), y si el mensaje
        // nuevo era muy largo, la persona solo veía la última línea, con todo lo demás (incluida
        // una posible pregunta al inicio) fuera de vista. Ahora se desplaza justo hasta el
        // principio del mensaje que se acaba de agregar, para que se lea desde el inicio.
        div.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return div; },
    // Agrega, debajo del último mensaje del asistente, una fila de botones de guía que el
    // usuario puede tocar en vez de tener que escribir algo. "opciones" es un array de
    // { texto: '...', accion: function() { ... } }.
    mostrarBotonesGuia: function(opciones) {
        var cont = document.createElement('div');
        cont.className = 'chat-guia-botones';
        opciones.forEach(function(op) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = op.texto;
            btn.onclick = op.accion;
            cont.appendChild(btn);
        });
        this.elementos.assistantResponse.appendChild(cont);
        cont.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    mostrarEstadoCarga: function() { var div = document.createElement('div'); div.className = 'chat-message assistant'; div.id = 'typing'; div.textContent = '⏳ Pensando...'; this.elementos.assistantResponse.appendChild(div); },
    quitarEstadoCarga: function() { var t = document.getElementById('typing'); if (t) t.remove(); },
    // Alias del escHtml global de arriba, por si algo llama a UIController.escHtml directamente.
    escHtml: escHtml,
    renderizarTarjetaArticulo: function(art) {
        var _tradCache = obtenerTraduccionCacheada(art.id);
        var _tituloMostrar = (_tradCache && _tradCache.titulo) || art.titulo;
        var _descMostrar = (_tradCache && _tradCache.descripcion) || art.descripcion;
        var tituloSeguro = escHtml(_tituloMostrar), descSeguro = escHtml(_descMostrar), imgSeguro = escHtml(art.imagen_url), iconoSeguro = escVal(art.icono || '📦');
        var imagenHTML = art.imagen_url ? '<img src="' + imgSeguro + '" class="card-img-real" alt="' + tituloSeguro + '">' : '<div class="card-img-top">' + escVal(art.icono) + '</div>';
        // Los textos viajan en atributos data-* (ya escapados) y los clics los atiende el listener
        // delegado del final del archivo. Ya no se arma JavaScript dentro de un onclick="...".
        return '<div class="card">' + imagenHTML + '<h3 class="card-title" data-id="' + escVal(art.id) + '" data-campo="titulo">' + tituloSeguro + '</h3>' +
            '<p class="card-text" data-id="' + escVal(art.id) + '" data-campo="descripcion">' + descSeguro + '</p>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">' +
            '<span style="font-size:20px;font-weight:bold;color:var(--verde-esmeralda);">S/ ' + escVal(art.precio) + '</span>' +
            '<span class="badge badge-disponible">🟢 ' + escHtml(traducirModalidad(art.modalidad)) + '</span></div>' +
            '<button class="btn-read-more" data-ui-accion="detalles" data-titulo="' + tituloSeguro + '" data-desc="' + descSeguro + '" data-img="' + imgSeguro + '" data-icono="' + iconoSeguro + '">' + escHtml(obtenerTextoChrome('chrome_ver_detalles')) + '</button>' +
            '<button class="btn-contactar" style="margin-top:8px;width:100%;" data-ui-accion="contactar" data-usuario="' + escVal(art.usuario_id) + '" data-producto="' + escVal(art.id) + '" data-titulo="' + tituloSeguro + '">📞 ' + escHtml(obtenerTextoChrome('chrome_contactar')) + '</button>' +
            (art.usuario_id ? '<button class="btn-contactar" style="margin-top:6px;width:100%;background:#6d5ce7;" data-ui-accion="compartir" data-producto="' + escVal(art.id) + '" data-titulo="' + tituloSeguro + '">🔗 Compartir</button>' : '') +
            '<button class="btn-reportar" style="margin-top:6px;width:100%;" data-ui-accion="reportar" data-titulo="' + tituloSeguro + '">🚩 ' + escHtml(obtenerTextoChrome('chrome_reportar')) + '</button></div>';
    },
    renderizarArticulos: function(lista) { Paginador.inicializar('articulosContainer', 'paginacionCatalogo', lista, 9, this.renderizarTarjetaArticulo); if (typeof TraduccionProductos !== 'undefined') TraduccionProductos.traducirEnSegundoPlano(lista, obtenerIdiomaPreferido()); },
    renderizarItemResultado: function(art) { var icono = art.icono || ''; var _tradCache = obtenerTraduccionCacheada(art.id); var _tituloMostrar = (_tradCache && _tradCache.titulo) || art.titulo; var _descMostrar = (_tradCache && _tradCache.descripcion) || art.descripcion; var tituloSeguro = escHtml(_tituloMostrar), descSeguro = escHtml(_descMostrar), imgSeguro = escHtml(art.imagen_url), catSeguro = escHtml(traducirCategoria(art.categoria)), paisSeguro = escHtml(art.pais), modSeguro = escHtml(traducirModalidad(art.modalidad)), iconoSeguro = escVal(icono); var imagenHTML = art.imagen_url ? '<img src="' + imgSeguro + '" class="result-img" alt="' + tituloSeguro + '">' : '<div class="result-icon-fallback">' + iconoSeguro + '</div>'; var exp = art._es_externo ? '<span class="badge badge-externo">🌐 ' + escHtml(obtenerTextoChrome('chrome_referencia_global')) + '</span>' : (art._es_expandido ? '<span class="badge badge-expandido">🌍 ' + escHtml(obtenerTextoChrome('chrome_zona_lejana')) + '</span>' : ''); var pais = art.pais ? '<span class="badge badge-pais">📍 ' + paisSeguro + '</span>' : ''; var modal = art.modalidad ? '<span class="badge badge-modalidad">' + modSeguro + '</span>' : ''; var patrocinado = art.es_patrocinado ? '<span class="badge" style="background:#F59E0B;color:#fff;">📢 ' + escHtml(obtenerTextoChrome('chrome_patrocinado')) + '</span>' : ''; var distanciaHTML = (typeof art.distancia_km === 'number' && !isNaN(art.distancia_km)) ? '<span class="badge badge-distancia"> ' + art.distancia_km + ' km</span>' : ''; return '<div class="result-item" data-ui-accion="detalles" data-titulo="' + tituloSeguro + '" data-desc="' + descSeguro + '" data-img="' + imgSeguro + '" data-icono="' + iconoSeguro + '">' + imagenHTML + '<div class="result-info"><div class="result-title" data-id="' + escVal(art.id) + '" data-campo="titulo">' + tituloSeguro + '</div><div class="result-category">' + catSeguro + '</div><div class="result-desc" data-id="' + escVal(art.id) + '" data-campo="descripcion" data-truncar="100">' + escHtml(String(_descMostrar || '').substring(0, 100)) + '...</div>' + '<div class="result-badges"><span class="badge badge-disponible">🟢 ' + escHtml(obtenerTextoChrome('chrome_disponible')) + '</span>' + distanciaHTML + pais + modal + patrocinado + exp + '</div></div>' + '<div class="result-actions"><div class="result-price">S/ ' + escVal(art.precio) + '</div><button class="btn-contactar" data-ui-accion="contactar" data-usuario="' + escVal(art.usuario_id) + '" data-producto="' + escVal(art.id) + '" data-titulo="' + tituloSeguro + '">📞 ' + escHtml(obtenerTextoChrome('chrome_contactar')) + '</button>' + (art.usuario_id ? '<button class="btn-contactar" style="background:#6d5ce7;" data-ui-accion="compartir" data-producto="' + escVal(art.id) + '" data-titulo="' + tituloSeguro + '">🔗 Compartir</button>' : '') + '<button class="btn-reportar" data-ui-accion="reportar" data-titulo="' + tituloSeguro + '">🚩 ' + escHtml(obtenerTextoChrome('chrome_reportar')) + '</button></div></div>'; },
    mostrarResultadosBusqueda: function(resultado) { this.formularioAbierto = false; this._vistaActual = 'busqueda'; this._ultimoResultadoBusqueda = resultado; this.elementos.searchBreadcrumb.style.display = 'flex'; this.elementos.searchQuery.textContent = resultado.query || ''; this.elementos.resultCount.textContent = resultado.coincidencias + ' ' + obtenerTextoChrome(resultado.coincidencias === 1 ? 'chrome_resultado_singular' : 'chrome_resultado_plural'); this.elementos.catalogContainer.style.display = 'none'; this.elementos.searchResultsContainer.style.display = 'block'; this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo'); var html = resultado._volverAMatriz ? '<div style="padding:6px 4px;"><a href="#" onclick="event.preventDefault();UIController.volverMatrizAnterior();">' + escHtml(obtenerTextoChrome('chrome_volver_matriz')) + '</a></div>' : ''; if (resultado.tipo === 'general') { html += '<div class="ai-context-banner">🆕 ' + escHtml(obtenerTextoChrome('chrome_busq_general')) + '</div>'; } else if (resultado.tipo === 'sin_resultados' || resultado.tipo === 'no_escribio' || resultado.tipo === 'sin_sentido') { /* el aviso va en el cuerpo, con sus botones */ } else if (resultado.lugar_sin_resultados) { html += '<div class="ai-context-banner expandido">📍 ' + escHtml(obtenerTextoChrome('chrome_no_encontramos_en')) + ' <strong>' + escHtml(resultado.lugar_sin_resultados) + '</strong>' + escHtml(obtenerTextoChrome('chrome_pero_si_otras_zonas')) + '</div>'; } else if (resultado.lugar_aplicado) { html += '<div class="ai-context-banner">📍 ' + escHtml(obtenerTextoChrome('chrome_filtrado_por')) + ' <strong>' + escHtml(resultado.lugar_aplicado) + '</strong></div>'; } else if (resultado.es_hibrido) { html += '<div class="ai-context-banner hibrido">🌐 <strong>' + escHtml(obtenerTextoChrome('chrome_hibrida_titulo')) + '</strong> ' + escHtml(obtenerTextoChrome('chrome_hibrida_texto')) + '</div>'; } else if (resultado.es_expandido) { html += '<div class="ai-context-banner expandido"> <strong>' + escHtml(obtenerTextoChrome('chrome_global_titulo')) + '</strong> ' + escHtml(obtenerTextoChrome('chrome_global_texto')) + '</div>'; } else { html += '<div class="ai-context-banner">📍 ' + escHtml(obtenerTextoChrome('chrome_mostrando_resultados_de')) + ' ' + UbicacionUsuario.ciudad + ', ' + UbicacionUsuario.pais + '</div>'; } if (resultado.orden_aplicado === 'precio_asc') { html += '<div class="ai-context-banner">💰 ' + escHtml(obtenerTextoChrome('chrome_orden_barato_caro')) + '</div>'; } else if (resultado.orden_aplicado === 'precio_desc') { html += '<div class="ai-context-banner">💰 ' + escHtml(obtenerTextoChrome('chrome_orden_caro_barato')) + '</div>'; } var hayExterno = (resultado.resultados_web && resultado.resultados_web.length) || (resultado.resultados_videos && resultado.resultados_videos.length);
if (resultado.aviso_externo) { html += '<div class="ai-context-banner expandido">🌐 ' + escHtml(obtenerTextoChrome('chrome_aviso_externo')) + '</div>'; } var esVacioPorTipo = (resultado.tipo === 'sin_resultados' || resultado.tipo === 'no_escribio' || resultado.tipo === 'sin_sentido'); if (esVacioPorTipo && !hayExterno) { html += this.htmlSinResultados(resultado); } else if (resultado.coincidencias === 0 && hayExterno) { html += '<div style="text-align:center;padding:20px;"><p>No tienes productos publicados para esto, pero encontramos lo siguiente:</p></div>'; } else if (resultado.coincidencias === 0) { var qSug = escHtml(resultado.query || ''); html += '<div style="text-align:center;padding:40px;"><p>No encontramos artículos con "' + escHtml(resultado.query || '') + '". Intenta con sinónimos, o publica tú mismo lo que buscas para que otros lo vean.</p><button class="btn-publicar" data-ui-accion="publicar-sugerido" data-q="' + qSug + '">📦 Publicar esto</button></div>'; } else { html += '<div id="resultadosProductosLista"></div>'; if (resultado.tipo === 'pocos') { if (resultado.puede_buscar_internet) { html += this.htmlAvisoPocos(resultado); } else if (resultado.internet_vacio) { html += '<div class="ai-context-banner" style="margin-top:16px;">🌐 ' + escHtml(obtenerTextoChrome('chrome_internet_vacio')) + '</div>'; } } } var self = this; if (resultado.resultados_web && resultado.resultados_web.length) { html += '<div class="ai-context-banner" style="margin-top:20px;">🌐 <strong>Resultados de internet</strong></div>'; html += resultado.resultados_web.map(function(w) { return '<div class="result-item" data-ui-accion="abrirlink" data-url="' + escHtml(w.link) + '"><div class="result-icon-fallback">🌐</div><div class="result-info"><div class="result-title">' + escHtml(w.titulo) + '</div><div class="result-desc">' + escHtml(w.resumen || '') + '</div></div></div>'; }).join(''); } if (resultado.resultados_videos && resultado.resultados_videos.length) { html += '<div class="ai-context-banner" style="margin-top:20px;">🎬 <strong>Videos de YouTube</strong></div>'; html += resultado.resultados_videos.map(function(v) { var miniatura = v.miniatura ? '<img src="' + escHtml(v.miniatura) + '" class="result-img" alt="' + escHtml(v.titulo) + '">' : '<div class="result-icon-fallback">🎬</div>'; return '<div class="result-item" data-ui-accion="abrirlink" data-url="' + escHtml(v.link) + '">' + miniatura + '<div class="result-info"><div class="result-title">' + escHtml(v.titulo) + '</div><div class="result-category">' + escHtml(v.canal) + '</div></div></div>'; }).join(''); } this.elementos.searchResultsContent.innerHTML = html; if (resultado.coincidencias > 0) { Paginador.inicializar('resultadosProductosLista', 'paginacionBusqueda', resultado.resultados, 9, this.renderizarItemResultado); if (typeof TraduccionProductos !== 'undefined') TraduccionProductos.traducirEnSegundoPlano(resultado.resultados, obtenerIdiomaPreferido()); } else { var pc = document.getElementById('paginacionBusqueda'); if (pc) pc.innerHTML = ''; } },
    // === BÚSQUEDA INTELIGENTE, FASE 1 (BITACORA-BUSQUEDA-INTELIGENTE-FASES.md) ===
    // Mensaje y botones cuando no hubo publicaciones. Los textos van por obtenerTextoChrome (15 idiomas) y el texto
    // buscado se escapa antes de ponerlo en el HTML y en data-q (se lee con dataset: nunca se interpreta como código).
    htmlSinResultados: function(r) {
        var q = escHtml(r.query || '');
        var clave = r.tipo === 'sin_sentido' ? 'chrome_busq_sin_sentido' : (r.tipo === 'no_escribio' ? 'chrome_busq_no_escribio' : 'chrome_busq_sin_resultados');
        var msg = escHtml(obtenerTextoChrome(clave)).replace('{q}', function() { return q; });
        var h = '<div style="text-align:center;padding:40px;"><p>' + msg + '</p>';
        if (r.internet_vacio) h += '<p>' + escHtml(obtenerTextoChrome('chrome_internet_vacio')) + '</p>';
        h += '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:14px;">';
        h += '<button class="btn-publicar" data-ui-accion="ver-recientes">' + escHtml(obtenerTextoChrome('chrome_btn_ultimo')) + '</button>';
        h += '<button class="btn-publicar" data-ui-accion="ver-categorias">' + escHtml(obtenerTextoChrome('chrome_btn_categorias')) + '</button>';
        if (r.tipo !== 'sin_sentido' && r.puede_buscar_internet && !r.internet_vacio) h += '<button class="btn-publicar" data-ui-accion="buscar-internet" data-q="' + q + '">' + escHtml(obtenerTextoChrome('chrome_btn_internet')) + '</button>';
        if (r.tipo === 'sin_resultados') h += '<button class="btn-publicar" data-ui-accion="publicar-sugerido" data-q="' + q + '">📦 Publicar esto</button>';
        return h + '</div></div>';
    },
    // Pocas publicaciones: se muestran y debajo va el botón para buscar también en internet (nunca se busca solo).
    htmlAvisoPocos: function(r) {
        return '<div class="ai-context-banner" style="margin-top:16px;text-align:center;"><p>' + escHtml(obtenerTextoChrome('chrome_busq_pocos')) + '</p>' +
            '<button class="btn-publicar" data-ui-accion="buscar-internet" data-q="' + escHtml(r.query || '') + '">' + escHtml(obtenerTextoChrome('chrome_btn_internet')) + '</button></div>';
    },
    // Botón "¿Buscar también en internet?": pide la web y YouTube y vuelve a pintar el mismo resultado con ellos debajo.
    buscarInternetDesdeResultado: async function(q, boton) {
        var base = this._ultimoResultadoBusqueda;
        if (boton) { boton.disabled = true; boton.textContent = obtenerTextoChrome('chrome_buscando_internet'); }
        var externo = await BuscadorMotor.buscarEnInternetYVideo(q);
        // Si la persona ya cambió de vista mientras esperaba, no se pisa lo que está viendo.
        if (this._ultimoResultadoBusqueda !== base || (boton && !boton.isConnected)) return;
        var hay = !!((externo.resultados_web && externo.resultados_web.length) || (externo.resultados_videos && externo.resultados_videos.length));
        var nuevo = Object.assign({}, base || { resultados: [], total: BuscadorMotor.catalogo.length, coincidencias: 0, query: q }, {
            resultados_web: externo.resultados_web, resultados_videos: externo.resultados_videos,
            puede_buscar_internet: false, aviso_externo: hay, internet_vacio: !hay
        });
        this.mostrarResultadosBusqueda(nuevo);
    },
    mostrarRecientesBusqueda: function() {
        var rec = BuscadorMotor.obtenerRecientes(12);
        this.mostrarResultadosBusqueda({ resultados: rec, total: BuscadorMotor.catalogo.length, coincidencias: rec.length, query: obtenerMensajeGuia('novedades_label'), es_expandido: false, es_hibrido: false, resultados_web: null, resultados_videos: null, tipo: 'general' });
    },
    // etiqueta permite reusar esta misma vista para Música, cambiando solo el ícono/texto del banner
    mostrarResultadosVideo: function(tema, videos, etiqueta) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        this._vistaActual = 'video'; this._ultimoVideo = { tema: tema, videos: videos, etiqueta: etiqueta };
        etiqueta = etiqueta || { icono: '🎬', titulo: 'Videos de YouTube', vacio: 'No encontramos videos sobre eso. Intenta con otras palabras.' };
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = tema || '';
        this.elementos.resultCount.textContent = videos.length + (videos.length === 1 ? ' video' : ' videos');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var html = '<div class="ai-context-banner hibrido">' + etiqueta.icono + ' <strong>' + etiqueta.titulo + '</strong></div>';
        if (!videos.length) {
            html += '<div style="text-align:center;padding:40px;"><p>' + etiqueta.vacio + '</p></div>';
        } else {
            var self = this;
            html += videos.map(function(v) {
                var miniatura = v.miniatura ? '<img src="' + escHtml(v.miniatura) + '" class="result-img" alt="' + escHtml(v.titulo) + '">' : '<div class="result-icon-fallback">' + etiqueta.icono + '</div>';
                return '<div class="result-item" data-ui-accion="abrirlink" data-url="' + escHtml(v.link) + '">' + miniatura + '<div class="result-info"><div class="result-title">' + escHtml(v.titulo) + '</div><div class="result-category">' + escHtml(v.canal) + '</div></div></div>';
            }).join('');
        }
        this.elementos.searchResultsContent.innerHTML = html;
    },
    mostrarResultadosWeb: function(tema, resultadosWeb) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        this._vistaActual = 'web'; this._ultimoWeb = { tema: tema, resultadosWeb: resultadosWeb };
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = tema || '';
        this.elementos.resultCount.textContent = resultadosWeb.length + ' ' + obtenerTextoChrome(resultadosWeb.length === 1 ? 'chrome_resultado_singular' : 'chrome_resultado_plural');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var html = '<div class="ai-context-banner hibrido">🌐 <strong>Resultados de internet</strong></div>';
        if (!resultadosWeb.length) {
            html += '<div style="text-align:center;padding:40px;"><p>No encontramos nada en internet sobre eso. Intenta con otras palabras.</p></div>';
        } else {
            var self = this;
            html += resultadosWeb.map(function(w) {
                return '<div class="result-item" data-ui-accion="abrirlink" data-url="' + escHtml(w.link) + '"><div class="result-icon-fallback">🌐</div><div class="result-info"><div class="result-title">' + escHtml(w.titulo) + '</div><div class="result-desc">' + escHtml(w.resumen || '') + '</div></div></div>';
            }).join('');
        }
        this.elementos.searchResultsContent.innerHTML = html;
    },
    mostrarMatrizLocalidad: function(matriz) { this.limpiarPaginacionVieja(); this.formularioAbierto = false; this._vistaActual = 'matriz'; this._ultimaMatrizLocalidad = matriz;
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = obtenerTextoChrome('chrome_tu_zona');
        this.elementos.resultCount.textContent = matriz.categorias.length + ' ' + obtenerTextoChrome(matriz.categorias.length === 1 ? 'chrome_categoria_singular' : 'chrome_categoria_plural');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var textoNivel = matriz.nivel === 'ciudad' ? obtenerTextoChrome('chrome_esto_hay_ciudad') : obtenerTextoChrome('chrome_esto_hay_pais');
        var html = '<div class="ai-context-banner">📍 <strong>' + escHtml(textoNivel) + (matriz.lugar ? ' (' + escHtml(matriz.lugar) + ')' : '') + ':</strong></div>';
        if (!matriz.categorias.length) {
            html += '<div style="text-align:center;padding:40px;"><p>' + escHtml(obtenerTextoChrome('chrome_sin_publicaciones_zona')) + '</p></div>';
        } else {
            var self = this;
            html += matriz.categorias.map(function(bloque) {
                var tarjetas = bloque.productos.map(function(art) { return self.renderizarItemResultado(art); }).join('');
                return '<div style="margin-bottom:24px;"><h3 style="margin:0 0 8px 4px;font-size:16px;">' + escHtml(traducirCategoria(bloque.nombre)) + '</h3>' + tarjetas + '</div>';
            }).join('');
        }
        this.elementos.searchResultsContent.innerHTML = html;
        if (typeof TraduccionProductos !== 'undefined') {
            var todosLosProductos = [];
            matriz.categorias.forEach(function(bloque) { todosLosProductos = todosLosProductos.concat(bloque.productos); });
            TraduccionProductos.traducirEnSegundoPlano(todosLosProductos, obtenerIdiomaPreferido());
        }
    },
    mostrarQuienesSomosEnMuro: function(texto) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        // Al cambiar de idioma NO se redibuja con el "texto" guardado (sería el texto del idioma viejo):
        // repintarVistaActual llama a _repintarQuienesSomos, que vuelve a pedir el texto en el idioma nuevo.
        this._vistaActual = 'quienes_somos';
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = 'Quiénes somos';
        this.elementos.resultCount.textContent = '';
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        this.elementos.searchResultsContent.innerHTML =
            '<div class="ai-context-banner">🌱 <strong>Sobre remarket-db</strong></div>' +
            '<div style="background:#fff;border-radius:12px;padding:20px;line-height:1.6;">' + escHtml(texto) + '</div>';
    },
    // Muestra un formulario (Comunícate con el Administrador, Libro de Reclamaciones, etc.)
    // en el muro central, en vez de un modal o del chat del Asistente IA -- mismo patrón visual
    // que mostrarQuienesSomosEnMuro: banner con ícono + tarjeta blanca, para que se sienta parte
    // de la misma página. formularioHTML ya viene armado (incluye su propio <form>).
    // ¿Hay una sesión iniciada? Entonces la vista pública (donde está el "muro") está oculta.
    _panelActivo: function() {
        var p = document.getElementById('userPanelView');
        return !!(p && p.classList.contains('active'));
    },

    // Con la sesión iniciada, los formularios (Contacto, Libro de Reclamaciones, Seguimiento, Opinión y Seguridad)
    // se dibujaban en la vista pública, que está oculta: la persona no los veía. Ahora se abren en una ventana
    // que sí se ve. BITACORA-PANEL-ENTREGAS-1-Y-2.md. Los formularios no cambian: se escriben igual y buscan sus
    // campos con los mismos ids.
    _mostrarFormularioEnModal: function(titulo, icono, formularioHTML) {
        this.cerrarModalFormulario(true);
        // Si quedó un formulario viejo en la zona oculta, se vacía: dos formularios con los mismos ids harían que
        // el código leyera los campos del oculto.
        if (this.elementos.searchResultsContent) this.elementos.searchResultsContent.innerHTML = '';
        this.formularioAbierto = true; // para que el cambio de idioma pueda retraducir lo abierto
        this.elementos.searchQuery.textContent = titulo; // la retraducción deja aquí el título nuevo
        var overlay = document.createElement('div');
        overlay.id = 'modalFormulario';
        overlay.className = 'modal-overlay';
        overlay.style.display = 'flex';
        overlay.style.justifyContent = 'center';
        overlay.dataset.icono = icono;
        overlay.innerHTML =
            '<div class="modal-fb modal-fb-scroll" role="dialog" aria-modal="true" aria-labelledby="modalFormularioTitulo">' +
                '<div class="modal-fb-header"><h3 id="modalFormularioTitulo">' + icono + ' ' + escHtml(titulo) + '</h3>' +
                '<button type="button" id="modalFormularioCerrar" aria-label="' + escHtml(textoUI('cerrar', 'Cerrar')) + '" onclick="UIController.cerrarModalFormulario()" style="border:none;background:none;font-size:20px;cursor:pointer;">✕</button></div>' +
                '<div class="modal-fb-body">' + formularioHTML + '</div>' +
            '</div>';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', function(e) { if (e.target === overlay) UIController.cerrarModalFormulario(); });
        this._teclaModalFormulario = function(e) { if (e.key === 'Escape') UIController.cerrarModalFormulario(); };
        document.addEventListener('keydown', this._teclaModalFormulario);
        // Mientras la ventana está abierta, la página de atrás no se desplaza
        this._overflowAntesModal = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        var primero = overlay.querySelector('input, select, textarea, button.op-nota') || overlay.querySelector('#modalFormularioCerrar');
        if (primero && primero.focus) { try { primero.focus(); } catch (err) {} }
    },

    cerrarModalFormulario: function(silencioso) {
        var m = document.getElementById('modalFormulario');
        if (m) m.remove();
        if (this._teclaModalFormulario) { document.removeEventListener('keydown', this._teclaModalFormulario); this._teclaModalFormulario = null; }
        if (this._overflowAntesModal !== undefined) { document.body.style.overflow = this._overflowAntesModal; this._overflowAntesModal = undefined; }
        if (!silencioso) this.formularioAbierto = false;
    },

    mostrarFormularioEnMuro: function(titulo, icono, formularioHTML) { if (this._panelActivo()) { return this._mostrarFormularioEnModal(titulo, icono, formularioHTML); } this.limpiarPaginacionVieja(); if (this._vistaActual !== 'formulario') { this._vistaAntesFormulario = this._vistaActual; } this.formularioAbierto = true;
        // No se repinta al cambiar de idioma: es un formulario abierto (la persona puede estar a
        // mitad de escribir algo), y redibujarlo lo borraría. Se deja tal cual está.
        this._vistaActual = 'formulario';
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = titulo;
        this.elementos.resultCount.textContent = '';
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        this.elementos.searchResultsContent.innerHTML =
            '<div style="padding:6px 4px;"><a href="#" onclick="event.preventDefault();UIController.volverDeFormulario();">← ' + escHtml(textoUI('volver_inicio', 'Volver al inicio')) + '</a></div>' +
            '<div class="ai-context-banner">' + icono + ' <strong>' + escHtml(titulo) + '</strong></div>' +
            '<div style="background:#fff;border-radius:12px;padding:20px;line-height:1.6;max-width:520px;">' + formularioHTML + '</div>';
    },
    _matrizPila: [],
    mostrarMatrizNiveles: function(matriz) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        this._matrizActual = matriz; this._vistaActual = 'matriz_niveles';
        this.elementos.searchBreadcrumb.style.display = 'flex';
        // Solo se traduce lo que se VE; los valores en español quedan en data-fila / data-col (abajo),
        // porque con ellos se hace la búsqueda al pulsar una celda.
        var _esPais = matriz.nivel === 'pais';
        var _lugar = _esPais ? traducirPais(matriz.lugar) : '';
        var _conLugar = function(clave) { return obtenerTextoChrome(clave).replace('{lugar}', function() { return _lugar; }); };
        this.elementos.searchQuery.textContent = _esPais ? _conLugar('chrome_matriz_de') : obtenerTextoChrome('chrome_matriz_mundial');
        this.elementos.resultCount.textContent = matriz.filas.length + ' ' + obtenerTextoChrome(matriz.filas.length === 1 ? 'chrome_categoria_singular' : 'chrome_categoria_plural');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var titulo = escHtml(_esPais ? _conLugar('chrome_cat_por_ciudad_en') : obtenerTextoChrome('chrome_cat_por_pais'));
        var volverHtml = this._matrizPila.length ? '<div style="padding:6px 4px;"><a href="#" onclick="event.preventDefault();UIController.volverMatrizAnterior();">' + escHtml(obtenerTextoChrome('chrome_volver')) + '</a></div>' : '';
        if (!matriz.filas.length || !matriz.columnas.length) {
            this.elementos.searchResultsContent.innerHTML = volverHtml + '<div class="ai-context-banner">📊 <strong>' + titulo + '</strong></div><div style="text-align:center;padding:40px;"><p>' + escHtml(obtenerTextoChrome('chrome_sin_pub_matriz')) + '</p></div>';
            return;
        }
        var html = volverHtml + '<div class="ai-context-banner">📊 <strong>' + titulo + '</strong></div>';
        html += '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;">';
        html += '<tr><th style="text-align:left;padding:10px;background:#F3F4F6;"></th>' + matriz.columnas.map(function(c) {
            // Países: idioma de la persona, con el nombre en español al pasar el cursor. Ciudades: tal cual.
            var ct = matriz.columnaTipo === 'pais' ? traducirPais(c) : c;
            var tt = (ct !== c) ? ' title="' + escVal(c) + '"' : '';
            return '<th' + tt + ' style="padding:10px;background:#F3F4F6;text-align:center;">' + escHtml(ct) + '</th>';
        }).join('') + '</tr>';
        html += matriz.filas.map(function(fila) {
            // Categoría en el idioma de la persona y, si es distinta, el español pequeño debajo (las publicaciones
            // y las búsquedas siguen en español). En español, o si no hay traducción, no se duplica nada.
            var catT = traducirCategoria(fila);
            var sub = (catT !== fila) ? '<div style="font-size:11px;font-weight:400;color:#6B7280;">' + escHtml(fila) + '</div>' : '';
            return '<tr><td style="padding:10px;font-weight:600;border-top:1px solid #E5E7EB;">' + escHtml(catT) + sub + '</td>' +
                matriz.columnas.map(function(col) {
                    var n = (matriz.datos[fila] && matriz.datos[fila][col]) || 0;
                    if (!n) return '<td style="padding:10px;text-align:center;border-top:1px solid #E5E7EB;color:#D1D5DB;">-</td>';
                    return '<td style="padding:10px;text-align:center;border-top:1px solid #E5E7EB;cursor:pointer;color:var(--purpura-ia);font-weight:700;" data-ui-accion="celda" data-fila="' + escVal(fila) + '" data-coltipo="' + escVal(matriz.columnaTipo) + '" data-col="' + escVal(col) + '">' + n + '</td>';
                }).join('') + '</tr>';
        }).join('');
        html += '</table></div>';
        this.elementos.searchResultsContent.innerHTML = html;
    },
    volverMatrizAnterior: function() {
        var anterior = this._matrizPila.pop();
        if (anterior) this.mostrarMatrizNiveles(anterior);
    },
    explorarCeldaMatriz: async function(categoria, colTipo, colValor) {
        this._matrizPila.push(this._matrizActual);
        if (colTipo === 'pais') {
            var matriz = BuscadorMotor.obtenerMatrizNiveles([categoria], 'pais', colValor);
            this.mostrarMatrizNiveles(matriz);
        } else {
            var resultado = await BuscadorMotor.ejecutarBusquedaHibrida(categoria + ' ' + colValor);
            resultado._volverAMatriz = true;
            this.mostrarResultadosBusqueda(resultado);
        }
    },
    mostrarListaCategorias: function(categorias) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        this._vistaActual = 'categorias'; this._ultimasCategorias = categorias;
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = 'Categorías';
        this.elementos.resultCount.textContent = categorias.length + (categorias.length === 1 ? ' categoría' : ' categorías');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var html = '<div class="ai-context-banner hibrido">📂 <strong>Categorías disponibles</strong></div>';
        if (!categorias.length) {
            html += '<div style="text-align:center;padding:40px;"><p>Todavía no hay categorías con productos publicados.</p></div>';
        } else {
            var self = this;
            html += '<div style="display:flex;flex-wrap:wrap;gap:10px;padding:16px 0;">' + categorias.map(function(c) {
                var nombreSeguro = escHtml(c.nombre);
                return '<button class="badge badge-modalidad" style="cursor:pointer;font-size:14px;padding:10px 16px;" data-ui-accion="categoria" data-nombre="' + nombreSeguro + '">' + nombreSeguro + ' (' + escVal(c.cantidad) + ')</button>';
            }).join('') + '</div>';
        }
        this.elementos.searchResultsContent.innerHTML = html;
    },
    buscarPorCategoriaClic: async function(nombreCategoria) {
        var resultado = await BuscadorMotor.ejecutarBusquedaHibrida(nombreCategoria);
        this.mostrarResultadosBusqueda(resultado);
    },
    contactarProducto: function(usuarioId, tituloProducto, productoId) {
        if (usuarioId) {
            // Con vendedor real: primero la ventana con sus medios de contacto (y el chat de remarket-db dentro de ella).
            // Si esa ventana no está cargada, se abre el chat directo como antes.
            if (typeof ContactosPagina !== 'undefined' && typeof ContactosPagina.abrirContactar === 'function') {
                ContactosPagina.abrirContactar(usuarioId, tituloProducto, productoId);
            } else if (typeof PanelUsuario !== 'undefined' && PanelUsuario.iniciarConversacionDirecta) {
                PanelUsuario.iniciarConversacionDirecta(usuarioId);
            }
        } else {
            // Productos de ejemplo/demo: no tienen un vendedor real detrás, así que en vez de
            // fingir un chat que nunca respondería, se invita a publicar algo real y parecido.
            if (confirm('Esta es una publicación de ejemplo y todavía no tiene un vendedor real. ¿Quieres publicar tú algo como "' + tituloProducto + '"?')) {
                if (typeof PanelUsuario !== 'undefined' && PanelUsuario.iniciarPublicacionDesdeAsistente) {
                    PanelUsuario.iniciarPublicacionDesdeAsistente(tituloProducto);
                }
            }
        }
    },
    mostrarResultadosPersonas: function(nombreBuscado, usuarios, nivelZona) { this.limpiarPaginacionVieja(); this.formularioAbierto = false;
        this._ultimaBusquedaPersonaNombre = nombreBuscado || '';
        this._vistaActual = 'personas'; this._ultimasPersonas = { nombreBuscado: nombreBuscado, usuarios: usuarios, nivelZona: nivelZona };
        this.elementos.searchBreadcrumb.style.display = 'flex';
        this.elementos.searchQuery.textContent = nombreBuscado || '';
        this.elementos.resultCount.textContent = usuarios.length + (usuarios.length === 1 ? ' persona' : ' personas');
        this.elementos.catalogContainer.style.display = 'none';
        this.elementos.searchResultsContainer.style.display = 'block';
        this.elementos.contentTitle.textContent = ' ' + obtenerTextoChrome('chrome_resultados_titulo');
        var activo = function(n) { return nivelZona === n ? 'activo' : ''; };
        var html = '<div class="ai-context-banner">👤 <strong>Búsqueda de personas:</strong> resultados por nombre, iniciales o zona en remarket-db</div>';
        html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 16px;">' +
            '<button type="button" id="filtroZona-local-resultados" class="compartir-filtro-zona ' + activo('local') + '" onclick="UIController.filtrarResultadosPersonasPorZona(\'local\')">' + eBP('zLocal') + '</button>' +
            '<button type="button" id="filtroZona-regional-resultados" class="compartir-filtro-zona ' + activo('regional') + '" onclick="UIController.filtrarResultadosPersonasPorZona(\'regional\')">' + eBP('zRegional') + '</button>' +
            '<button type="button" id="filtroZona-pais-resultados" class="compartir-filtro-zona ' + activo('pais') + '" onclick="UIController.filtrarResultadosPersonasPorZona(\'pais\')">' + eBP('zPais') + '</button>' +
            '</div>';
        var rMotor = usuarios.motor || null;
        if (rMotor && typeof PanelUsuario !== 'undefined' && PanelUsuario._entendiMotorHtml) html += PanelUsuario._entendiMotorHtml(rMotor, 'font-size:12px;color:var(--texto-secundario);margin-bottom:6px;');
        if (!usuarios.length) {
            var textoVacioP = rMotor ? escHtml(rMotor.mensaje || tBP('sinRes')) : escHtml(tBP('sinRes'));
            html += '<div style="text-align:center;padding:40px;"><p>' + textoVacioP + '</p>' +
                ((rMotor && rMotor.requiere === 'localidad') ? '<button type="button" class="btn-contactar" onclick="PanelUsuario.abrirModalConfiguracion()">' + eBP('defineLoc') + '</button>' : '') + '</div>';
        } else {
            var self = this;
            html += usuarios.map(function(u) {
                var nombreSeguro = escHtml(u.nombre_completo);
                var iniciales = (u.nombre_completo || 'U').trim().charAt(0).toUpperCase();
                var avatar = u.foto_perfil ? '<img src="' + escHtml(u.foto_perfil) + '" class="result-img" alt="' + nombreSeguro + '">' : '<div class="result-icon-fallback">' + iniciales + '</div>';
                return '<div class="result-item" data-ui-accion="vistaprevia" data-id="' + escVal(u.id) + '">' + avatar +
                    '<div class="result-info"><div class="result-title">' + nombreSeguro + '</div><div class="result-category">' + (u.nombre_usuario ? '@' + escHtml(u.nombre_usuario) : 'Usuario de remarket-db') + '</div>' +
                    (u.ofertas || []).map(function(o) { return '<div class="result-category">🏷️ ' + escHtml(o.titulo || '') + (o.ciudad ? ' · ' + escHtml(o.ciudad) : '') + '</div>'; }).join('') + '</div>' +
                    '<div class="result-actions">' +
                    '<button class="btn-contactar" data-ui-accion="vistaprevia" data-id="' + escVal(u.id) + '">👁️ Vista previa</button>' +
                    '<button class="btn-contactar" data-ui-accion="mensajepersona" data-id="' + escVal(u.id) + '">💬 Mensaje</button>' +
                    '</div></div>';
            }).join('');
        }
        this.elementos.searchResultsContent.innerHTML = html;
    },
    // Vuelve a buscar personas combinando el último nombre escrito con la zona elegida (o la quita si ya estaba activa)
    filtrarResultadosPersonasPorZona: async function(nivel) {
        var btn = document.getElementById('filtroZona-' + nivel + '-resultados');
        var yaActivo = btn && btn.classList.contains('activo');
        var nuevoNivel = yaActivo ? null : nivel;
        var nombre = this._ultimaBusquedaPersonaNombre || '';
        // con el motor nuevo se repite la frase completa de la búsqueda anterior (no solo el nombre), para no perder "vende piano", etc.
        var previa = this._ultimasPersonas && this._ultimasPersonas.usuarios;
        if (previa && previa.motor && previa.motor.ficha && previa.motor.ficha.texto) nombre = previa.motor.ficha.texto;
        var motorOk = PanelUsuario._motorPersonasListo && PanelUsuario._motorPersonasListo();
        // con el motor se repite la frase completa (la zona del botón manda cuando la frase no trae lugar); sin motor, la búsqueda de siempre
        var usuarios = await PanelUsuario.buscarUsuariosPorNombre(nombre, nuevoNivel, !!motorOk, { canal: 'paginaZona' });
        if (usuarios.descartada) return;
        this.mostrarResultadosPersonas(nombre, usuarios, nuevoNivel);
    },
    // Vuelve a dibujar lo que esté en pantalla en ese momento (resultados de búsqueda, "Ver mi
    // zona" o el muro), sin volver a pedir nada a la base de datos ni a la IA -- reutiliza los
    // mismos datos que ya se habían mostrado, pero con las funciones de texto fijo (obtenerTextoChrome,
    // traducirCategoria, etc.) ya apuntando al idioma nuevo. Se llama desde i18n.js cada vez que
    // la persona cambia de idioma, para que no se quede pegado en el idioma con el que se dibujó
    // la vista por primera vez.
    // "Quiénes somos" se repinta pidiendo de nuevo el texto y traduciéndolo al idioma nuevo (usa el
    // caché de la columna "traducciones", así que si ya existe no gasta IA). El número de turno evita
    // que una respuesta lenta de un idioma anterior pise a la del idioma más reciente, y la
    // comprobación de _vistaActual evita pintar si la persona ya se fue a otra pantalla.
    _repintarQuienesSomos: async function(idioma) {
        if (typeof Institucional === 'undefined' || !Institucional.obtenerTextoQuienesSomos || !Institucional.traducirTextoInstitucional) return;
        var turno = this._turnoQuienesSomos = (this._turnoQuienesSomos || 0) + 1;
        try {
            var registro = await Institucional.obtenerTextoQuienesSomos();
            var texto = await Institucional.traducirTextoInstitucional(registro.id, registro.contenido, registro.traducciones, idioma || obtenerIdiomaPreferido());
            if (turno !== this._turnoQuienesSomos || this._vistaActual !== 'quienes_somos') return;
            this.mostrarQuienesSomosEnMuro(texto);
        } catch (e) { /* si falla, se deja lo que ya estaba en pantalla */ }
    },

    repintarVistaActual: function(idioma) {
        // "quienes_somos" y "formulario" se dejan tal cual están (ver el aviso en cada una de esas
        // funciones); para el resto, si hay datos guardados de esa vista, se vuelve a dibujar con ellos.
        if (this._vistaActual === 'busqueda' && this._ultimoResultadoBusqueda) {
            this.mostrarResultadosBusqueda(this._ultimoResultadoBusqueda);
        } else if (this._vistaActual === 'matriz' && this._ultimaMatrizLocalidad) {
            this.mostrarMatrizLocalidad(this._ultimaMatrizLocalidad);
        } else if (this._vistaActual === 'matriz_niveles' && this._matrizActual) {
            this.mostrarMatrizNiveles(this._matrizActual);
        } else if (this._vistaActual === 'categorias' && this._ultimasCategorias) {
            this.mostrarListaCategorias(this._ultimasCategorias);
        } else if (this._vistaActual === 'personas' && this._ultimasPersonas) {
            this.mostrarResultadosPersonas(this._ultimasPersonas.nombreBuscado, this._ultimasPersonas.usuarios, this._ultimasPersonas.nivelZona);
        } else if (this._vistaActual === 'video' && this._ultimoVideo) {
            this.mostrarResultadosVideo(this._ultimoVideo.tema, this._ultimoVideo.videos, this._ultimoVideo.etiqueta);
        } else if (this._vistaActual === 'web' && this._ultimoWeb) {
            this.mostrarResultadosWeb(this._ultimoWeb.tema, this._ultimoWeb.resultadosWeb);
        } else if (this._vistaActual === 'quienes_somos') {
            this._repintarQuienesSomos(idioma); // vuelve a pedir el texto ya traducido (con caché), no reutiliza el viejo
        } else if (this._vistaActual === 'formulario') {
            return; // a propósito: no se toca, para no borrar lo que la persona esté escribiendo
        } else if (typeof ContenidoInfo !== 'undefined' && typeof usuarioActual !== 'undefined' && !usuarioActual && document.getElementById('articulosContainer')) {
            ContenidoInfo.mostrarEnMuro(idioma); // vista por defecto: el artículo del muro
        }
    },

    // Vuelve desde un formulario (Reportar, Contacto, Libro de Reclamaciones) a la pantalla que la persona
    // tenía antes de abrirlo (búsqueda, "Ver mi zona", categorías, etc.), reusando los datos que cada
    // pantalla ya guarda para repintarse al cambiar de idioma. Si no había una pantalla con datos que
    // restaurar (venía del inicio, o de "Quiénes somos"), hace lo de siempre: ir al inicio.
    volverDeFormulario: function() {
        var previa = this._vistaAntesFormulario;
        this._vistaAntesFormulario = null;
        var datosDeVista = { busqueda: this._ultimoResultadoBusqueda, matriz: this._ultimaMatrizLocalidad, matriz_niveles: this._matrizActual, categorias: this._ultimasCategorias, personas: this._ultimasPersonas, video: this._ultimoVideo, web: this._ultimoWeb };
        if (previa && datosDeVista[previa]) {
            this.formularioAbierto = false;
            this._vistaActual = previa;
            this.repintarVistaActual(obtenerIdiomaPreferido());
            return;
        }
        this.cerrarResultados();
    },
    cerrarResultados: function() { this.formularioAbierto = false; this._vistaActual = 'muro'; this.elementos.searchResultsContainer.style.display = 'none'; this.elementos.searchBreadcrumb.style.display = 'none'; this.elementos.catalogContainer.style.display = 'block'; var t = UI_TRANSLATIONS[obtenerIdiomaPreferido()] || UI_TRANSLATIONS['es']; this.elementos.contentTitle.textContent = ' ' + (t.content_title || 'Catálogo de Economía Circular'); },
    abrirModal: function(titulo, desc, imgUrl, icono) { document.getElementById('modalTitle').innerText = titulo; document.getElementById('modalDesc').innerText = desc; var imgContainer = document.getElementById('modalImgContainer'); if (imgUrl) { imgContainer.innerHTML = '<img src="' + escHtml(imgUrl) + '" class="modal-img-real" alt="' + escHtml(titulo) + '">'; } else { imgContainer.innerHTML = '<div style="font-size:80px;">' + escHtml(icono) + '</div>'; } var btnQR = document.getElementById('btnVerQR'); btnQR.onclick = function() { var urlProducto = window.location.origin + '?producto=' + encodeURIComponent(titulo); var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(urlProducto) + '&bgcolor=ffffff&color=8B5CF6'; document.getElementById('qrImageContainer').innerHTML = '<img src="' + qrUrl + '" alt="QR del producto">'; document.getElementById('qrModal').style.display = 'flex'; }; this.elementos.modal.style.display = 'flex'; },
    cerrarModal: function() { this.elementos.modal.style.display = 'none'; },
    cerrarQRModal: function() { document.getElementById('qrModal').style.display = 'none'; }
};

// ============================================================
// Clics de tarjetas, resultados, categorías, matriz y personas (listener delegado)
// ------------------------------------------------------------
// Antes cada botón llevaba un onclick="UIController.abrirModal('TITULO', ...)" con el texto pegado
// dentro del JavaScript, y un texto con comilla o barra invertida podía salirse de ahí y ejecutar
// código. Ahora el texto va en atributos data-* y se lee con dataset, que lo devuelve como texto
// puro: nunca se interpreta como código.
// Un clic en un botón interior gana sobre su contenedor (closest busca de adentro hacia afuera),
// así que ya no hace falta event.stopPropagation().
// ============================================================
document.addEventListener('click', function(ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-ui-accion]') : null;
    if (!el) return;
    var accion = el.getAttribute('data-ui-accion');
    var d = el.dataset;
    if (accion === 'detalles') {
        UIController.abrirModal(d.titulo || '', d.desc || '', d.img || '', d.icono || '');
    } else if (accion === 'contactar') {
        UIController.contactarProducto(d.usuario || null, d.titulo || '', d.producto || null);
    } else if (accion === 'compartir') {
        if (window.abrirCompartirAnuncio) window.abrirCompartirAnuncio(d.producto, d.titulo || '');
    } else if (accion === 'reportar') {
        Institucional.reportarPublicacion(d.titulo || '');
    } else if (accion === 'abrirlink') {
        // Solo http(s): un enlace "javascript:..." que llegue de una búsqueda externa no se abre.
        if (/^https?:\/\//i.test(d.url || '')) window.open(d.url, '_blank', 'noopener');
    } else if (accion === 'publicar-sugerido') {
        PanelUsuario.iniciarPublicacionDesdeAsistente(d.q || '');
    } else if (accion === 'celda') {
        UIController.explorarCeldaMatriz(d.fila || '', d.coltipo || '', d.col || '');
    } else if (accion === 'categoria') {
        UIController.buscarPorCategoriaClic(d.nombre || '');
    } else if (accion === 'vistaprevia') {
        PanelUsuario.abrirVistaPreviaPersona(d.id);
    } else if (accion === 'mensajepersona') {
        PanelUsuario.iniciarConversacionDirecta(d.id);
    } else if (accion === 'buscar-internet') {
        UIController.buscarInternetDesdeResultado(d.q || '', el);
    } else if (accion === 'ver-recientes') {
        UIController.mostrarRecientesBusqueda();
    } else if (accion === 'ver-categorias') {
        UIController.mostrarListaCategorias(BuscadorMotor.obtenerCategoriasDisponibles());
    }
});
