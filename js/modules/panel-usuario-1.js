var PanelUsuario = {
    // === MENÚ DE PERFIL === [FASE 2.2 - Barra Superior Mejorada]
    toggleMenuPerfil: function() {
        var el = document.getElementById('userMenuDropdown');
        if (el) el.classList.toggle('abierto');
    },
    cerrarMenuPerfil: function() {
        var el = document.getElementById('userMenuDropdown');
        if (el) el.classList.remove('abierto');
    },

    // === MOSTRAR/OCULTAR PANEL === [FASE 2.1 - Layout de 3 Columnas]
    mostrar: function() {
        // Si el panel ya estaba abierto (al entrar o recargar la página esta función se llama 2 o 3 veces seguidas,
        // desde updateUIForUser e irAlFeed), solo se refrescan las tarjetas: no se borra el muro, no se limpia el
        // buscador y no se vuelve a pedir el feed. Eso causaba el parpadeo "Cargando publicaciones…" al entrar.
        var yaActivo = document.getElementById('userPanelView').classList.contains('active');
        if (yaActivo) { this.actualizarTarjetasUsuario(); return; }
        document.getElementById('publicView').classList.add('hidden');
        document.getElementById('userPanelView').classList.add('active');
        var buscador = document.getElementById('dynamicSearch');
        if (buscador) buscador.value = ''; // el panel empieza con el buscador limpio, sin arrastrar lo que se escribió en la página pública
        this.moverWidgetsAlPanel();
        this.actualizarTarjetasUsuario();
        this.cargarFeed();
        this.cargarTendencias();
    },
    ocultar: function() {
        document.getElementById('userPanelView').classList.remove('active');
        document.getElementById('publicView').classList.remove('hidden');
        var buscador = document.getElementById('dynamicSearch');
        if (buscador) buscador.value = '';
        this.moverWidgetsAPublico();
    },
    moverWidgetsAlPanel: function() {
        var asistente = document.getElementById('assistantBox');
        var sponsors = document.getElementById('sponsorsBox');
        if (asistente) document.getElementById('assistantSlotRight').appendChild(asistente);
        if (sponsors) document.getElementById('sponsorsSlotRight').appendChild(sponsors);
    },
    moverWidgetsAPublico: function() {
        var asistente = document.getElementById('assistantBox');
        var sponsors = document.getElementById('sponsorsBox');
        var publicLeft = document.getElementById('publicSidebarLeft');
        var sidebarRight = document.querySelector('#publicView .sidebar-right');
        var banner = document.getElementById('bannerText');
        if (asistente && publicLeft) publicLeft.appendChild(asistente);
        if (sponsors && sidebarRight) {
            if (banner) sidebarRight.insertBefore(sponsors, banner.nextSibling);
            else sidebarRight.appendChild(sponsors);
        }
    },

    // === TARJETAS DE USUARIO === [FASE 2.1 - Columna Izquierda]
    actualizarTarjetasUsuario: function() {
        if (!usuarioActual) return;
        var intereses = document.getElementById('interesesContent');
        var cats = usuarioActual.categoria ? usuarioActual.categoria.split(',').map(function(c) { return c.trim(); }) : ['General'];
        intereses.innerHTML = cats.map(function(c) { return '<span class="interest-tag">' + c + '</span>'; }).join('');
        this.cargarLocalidad();
    },
    cargarLocalidad: async function() {
        var el = document.getElementById('alcanceContent');
        if (!usuarioActual) return;
        if (usuarioActual.localidad_id) {
            try {
                var { data, error } = await supabase.from('localidades').select('*').eq('id', usuarioActual.localidad_id).maybeSingle();
                if (!error && data) {
                    var ciudad = data.ciudad || data.nombre || data.localidad || '';
                    var pais = data.pais || data.pais_nombre || '';
                    el.innerHTML = '<strong style="color:#7C3AED;">' + (ciudad || 'Tu zona') + '</strong><br>' + (pais || '') + '<br><span style="font-size:12px;">Publicaciones filtradas por tu localidad</span>';
                    return;
                }
            } catch (e) { console.warn('Localidad no disponible:', e); }
        }
        if (usuarioActual.ciudad) {
            el.innerHTML = '<strong style="color:#7C3AED;">' + this.escHtml(usuarioActual.ciudad) + '</strong><br>' + this.escHtml(usuarioActual.pais || '') + '<br><span style="font-size:12px;">Tu ciudad aún no está en nuestra lista de localidades</span>';
            return;
        }
        el.innerHTML = '<strong style="color:#7C3AED;">' + (UbicacionUsuario.ciudad || 'Global') + '</strong><br>' + (UbicacionUsuario.pais || 'Mundo') + '<br><span style="font-size:12px;">Define tu localidad en Configuración</span>';
    },

    // === UTILIDADES === [Helpers generales, sin fase específica]
    tiempoRelativo: function(fecha) {
        if (!fecha) return 'Reciente';
        var diff = Date.now() - new Date(fecha).getTime();
        var mins = Math.floor(diff / 60000);
        if (mins < 1) return 'Ahora';
        if (mins < 60) return 'Hace ' + mins + ' min';
        var hrs = Math.floor(mins / 60);
        if (hrs < 24) return 'Hace ' + hrs + ' h';
        var dias = Math.floor(hrs / 24);
        if (dias < 7) return 'Hace ' + dias + ' d';
        return new Date(fecha).toLocaleDateString('es-PE');
    },
    escHtml: function(str) {
        if (!str) return '';
        return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    },
    // Genera el HTML de un avatar (foto o inicial) de forma centralizada, siempre escapado.
    // Reemplaza los ${foto}/${nombre} sueltos que se repetían en cada archivo -- así el escape
    // no depende de que cada función se acuerde de aplicarlo por su cuenta.
    // opts: { tam: número en px (default 40), clase: clase CSS del <img>, estiloExtra: CSS extra para el <img>,
    //         onclick: string JS para el atributo onclick, claseFallback: clase CSS del div de inicial,
    //         estiloFallbackExtra: CSS extra para el div de inicial (ej. font-size) }
    avatarHtml: function(foto, nombre, opts) {
        opts = opts || {};
        var tam = opts.tam || 40;
        var inicial = (nombre || 'U').trim().charAt(0).toUpperCase() || 'U';
        var claseAttr = opts.clase ? ' class="' + this.escHtml(opts.clase) + '"' : '';
        var onclickAttr = opts.onclick ? ' onclick="' + opts.onclick + '"' : '';
        if (foto) {
            var estiloImg = 'width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;object-fit:cover;' + (opts.estiloExtra || '');
            return '<img src="' + this.escHtml(foto) + '" alt="' + this.escHtml(nombre || 'Foto de perfil') + '" style="' + estiloImg + '"' + claseAttr + onclickAttr + '>';
        }
        var claseFallback = opts.claseFallback ? ' class="' + this.escHtml(opts.claseFallback) + '"' : '';
        var estiloFallback = 'width:' + tam + 'px;height:' + tam + 'px;' + (opts.claseFallback ? '' : 'border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--gris-claro,#e5e7eb);') + (opts.estiloFallbackExtra || opts.estiloExtra || '');
        return '<div' + claseFallback + ' style="' + estiloFallback + '"' + onclickAttr + '>' + this.escHtml(inicial) + '</div>';
    },
    mostrarToast: function(msg) {
        var t = document.createElement('div');
        t.textContent = msg;
        t.style.cssText = 'position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 18px;border-radius:20px;font-size:13px;z-index:900;box-shadow:0 4px 15px rgba(0,0,0,0.2);max-width:90%;text-align:center;';
        document.body.appendChild(t);
        setTimeout(function() { t.remove(); }, 2500);
    },

    // === RENDER POST === [FASE 4.1 - Tarjetas de Publicación Estilo Facebook]
    // Botón "Contactar" de una publicación del muro: abre la ventana con los medios del vendedor (contactos.js).
    // Lee autor y título de la propia publicación en pantalla; si la ventana no está cargada, abre el chat directo.
    contactarPublicacion: function(id) {
        var art = document.querySelector('.feed-post[data-id="' + String(id).replace(/"/g, '') + '"]');
        if (!art) return;
        var autor = art.getAttribute('data-autor');
        var t = art.querySelector('.feed-post-title');
        var titulo = t ? t.textContent : '';
        if (typeof ContactosPagina !== 'undefined' && typeof ContactosPagina.abrirContactar === 'function') ContactosPagina.abrirContactar(autor, titulo, id);
        else this.iniciarConversacionDirecta(autor);
    },

    renderPost: function(item, autor, yaLike) {
        var imgs = [];
        if (item.imagen_url) imgs.push(item.imagen_url);
        if (item.imagenes && Array.isArray(item.imagenes)) imgs = imgs.concat(item.imagenes);
        if (item.fotos && Array.isArray(item.fotos)) imgs = imgs.concat(item.fotos);
        imgs = imgs.slice(0, 5);
        var id = this.escHtml(item.id);
        var imgHtml;
        if (imgs.length > 1) {
            imgHtml = '<div class="feed-post-carousel">' +
                '<div class="feed-post-carousel-track" id="carruselTrack-' + id + '" onscroll="PanelUsuario.actualizarDotsCarrusel(this)">' +
                imgs.map(function(u, i) { return '<img class="feed-post-image" src="' + this.escHtml(u) + '" alt="' + this.escHtml(item.titulo || '') + ' foto ' + (i + 1) + '">'; }, this).join('') +
                '</div>' +
                '<button type="button" class="feed-post-carousel-arrow prev" onclick="PanelUsuario.moverCarrusel(\'' + id + '\', -1)">‹</button>' +
                '<button type="button" class="feed-post-carousel-arrow next" onclick="PanelUsuario.moverCarrusel(\'' + id + '\', 1)">›</button>' +
                '<div class="feed-post-carousel-dots">' + imgs.map(function(u, i) { return '<span class="dot' + (i === 0 ? ' active' : '') + '"></span>'; }).join('') + '</div>' +
                '</div>';
        } else if (imgs.length === 1) {
            imgHtml = '<img class="feed-post-image" src="' + this.escHtml(imgs[0]) + '" alt="' + this.escHtml(item.titulo || '') + '">';
        } else {
            imgHtml = '<div class="feed-post-image-placeholder">' + (item.icono || '📦') + '</div>';
        }
        var nombre = autor ? ((autor.nombres || '') + ' ' + (autor.apellidos || '')).trim() : 'Usuario';
        var inicial = nombre.charAt(0).toUpperCase() || 'U';
        var avatarHtml = (autor && autor.foto_perfil) ? '<img src="' + this.escHtml(autor.foto_perfil) + '" style="width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0;cursor:pointer;" onclick="PanelUsuario.cargarPerfilUsuario(\'' + this.escHtml(item.usuario_id || '') + '\')">' : '<div class="feed-post-avatar" style="cursor:pointer;" onclick="PanelUsuario.cargarPerfilUsuario(\'' + this.escHtml(item.usuario_id || '') + '\')">' + inicial + '</div>';
        var ciudad = item.ciudad || item.localidad || UbicacionUsuario.ciudad || '';
        var vistas = item.vistas || 0;
        var likesCount = item.likes_count || 0;
        var comentariosCount = item.comentarios_count || 0;
        var MODALIDADES = { venta: 'Venta', trueque: 'Trueque', donacion: 'Donación', servicio: 'Servicio' };
        var modalidadTexto = MODALIDADES[item.modalidad] || '';
        var precio = item.precio != null ? 'S/ ' + item.precio : (item.precio_oferta != null ? 'S/ ' + item.precio_oferta : (modalidadTexto === 'Donación' ? 'Gratis' : 'Consultar'));
        var precioHtml = precio + (modalidadTexto ? ' <span style="font-size:13px;font-weight:600;color:var(--texto-secundario);">· ' + modalidadTexto + '</span>' : '');
        var autorUid = this.escHtml(item.usuario_id || '');
        var esPropio = usuarioActual && item.usuario_id === usuarioActual.id;
        var menuAutorHtml = '';
        if (autorUid && !esPropio) {
            menuAutorHtml = '<div class="autor-menu-wrapper" style="margin-left:auto;position:relative;">' +
                '<button class="autor-menu-btn" onclick="PanelUsuario.toggleMenuAutor(\'' + id + '\')">⋯</button>' +
                '<div class="autor-menu-dropdown" id="autorMenu-' + id + '">' +
                '<button onclick="PanelUsuario.toggleSeguir(\'' + autorUid + '\', \'' + id + '\')" id="seguirBtn-' + id + '">➕ Seguir</button>' +
                '<button onclick="PanelUsuario.contactarPublicacion(\'' + id + '\')">📞 Contactar</button>' +
                '<button onclick="PanelUsuario.toggleFavoritoUsuario(\'' + autorUid + '\', \'' + id + '\')" id="prefBtn-' + id + '">⭐ Marcar preferido</button>' +
                '<button onclick="PanelUsuario.toggleBloqueado(\'' + autorUid + '\', \'' + id + '\')" class="logout-item">🚫 Bloquear usuario</button>' +
                '<button onclick="PanelUsuario.abrirModalReportar(\'' + id + '\')" class="logout-item">🚩 Reportar publicación</button>' +
                '</div></div>';
        }
        var videoHtmlFeed = '';
        if (item.video_url && /^https:\/\//i.test(String(item.video_url).trim())) {
            videoHtmlFeed = '<a href="' + this.escHtml(item.video_url) + '" target="_blank" rel="noopener" style="display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--borde);text-decoration:none;color:inherit;">' +
                (item.video_miniatura ? '<img src="' + this.escHtml(item.video_miniatura) + '" style="width:56px;height:56px;object-fit:cover;border-radius:6px;flex-shrink:0;">' : '<span style="font-size:24px;">▶️</span>') +
                '<div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">▶️ ' + this.escHtml(item.video_titulo || 'Video') + '</div>' +
                '<div style="font-size:11px;color:var(--texto-secundario);">' + (item.video_plataforma === 'youtube' ? 'YouTube' : item.video_plataforma === 'tiktok' ? 'TikTok' : 'Instagram') + '</div></div></a>';
        }
        var contactarHtml = (autorUid && !esPropio) ? '<div style="padding:0 16px 12px;"><button type="button" onclick="PanelUsuario.contactarPublicacion(\'' + id + '\')" style="width:100%;border:0;border-radius:10px;padding:10px;cursor:pointer;background:var(--purpura-ia,#8B5CF6);color:#fff;font-family:inherit;"><span style="display:block;font-size:15px;font-weight:700;">📞 Contactar</span><span style="display:block;font-size:12px;">Ver formas de contacto</span></button></div>' : '';
        return '<article class="feed-post" data-id="' + id + '" data-autor="' + autorUid + '">' +
            '<div class="feed-post-header">' + avatarHtml +
            '<div class="feed-post-meta"><div class="feed-post-name" style="cursor:pointer;" onclick="PanelUsuario.cargarPerfilUsuario(\'' + autorUid + '\')">' + this.escHtml(nombre) + (item.es_patrocinado ? ' <span style="background:#F59E0B;color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;vertical-align:middle;">📢 PATROCINADO</span>' : '') + '</div>' +
            '<div class="feed-post-time">' + this.tiempoRelativo(item.created_at || item.fecha_creacion) + '</div>' +
            (ciudad ? '<div class="feed-post-location">📍 ' + this.escHtml(ciudad) + '</div>' : '') + '</div>' + menuAutorHtml + '</div>' +
            videoHtmlFeed +
            imgHtml +
            '<div class="feed-post-body"><div class="feed-post-title">' + this.escHtml(item.titulo || item.nombre || 'Sin título') + '</div>' +
            '<div class="feed-post-desc">' + this.escHtml((item.descripcion || item.detalle || '').substring(0, 200)) + '</div>' +
            '<div class="feed-post-price">' + precioHtml + '</div></div>' + contactarHtml +
            '<div class="feed-post-stats">👁️ ' + vistas + ' vistas · <span id="likesCount-' + id + '">' + likesCount + '</span> me gusta · <span id="commentsCount-' + id + '">' + comentariosCount + '</span> <span id="commentsLabel-' + id + '">' + (comentariosCount === 1 ? 'comentario' : 'comentarios') + '</span></div>' +
            '<div class="feed-post-actions">' +
            '<button class="feed-action-btn' + (yaLike ? ' active-like' : '') + '" id="likeBtn-' + id + '" onclick="PanelUsuario.toggleLike(\'' + id + '\')">' + (yaLike ? '💜' : '👍') + ' Me gusta</button>' +
            '<button class="feed-action-btn" onclick="PanelUsuario.toggleComentarios(\'' + id + '\')">💬 Comentar</button>' +
            '<button class="feed-action-btn" onclick="PanelUsuario.abrirModalCompartirFB(\'' + id + '\')">🔄 Compartir</button>' +
            '<button class="feed-action-btn" id="saveBtn-' + id + '" onclick="PanelUsuario.accionFeed(\'save\',\'' + id + '\')">🔖 Guardar</button>' +
            '</div>' +
            '<div class="feed-comments-box" id="commentsBox-' + id + '" style="display:none;padding:12px 16px;border-top:1px solid var(--borde-suave);background:var(--fondo-secundario);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
            '<span style="font-weight:600;font-size:14px;color:var(--texto-principal);">💬 Comentarios</span>' +
            '<span id="commentsCountBox-' + id + '" style="font-size:13px;color:var(--texto-secundario);">' + comentariosCount + '</span>' +
            '</div>' +
            '<div id="commentsList-' + id + '" style="margin-bottom:12px;"></div>' +
            '<div class="comment-input-wrapper">' +
            '<div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg, var(--purpura-ia), var(--azul-confianza));color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;" id="commentAvatar-' + id + '">' + (usuarioActual ? ((usuarioActual.nombres || 'U').charAt(0).toUpperCase()) : 'U') + '</div>' +
            '<input type="text" class="comment-input" maxlength="1000" id="commentInput-' + id + '" placeholder="Escribe un comentario..." style="flex:1;border:none;padding:10px 0;font-size:14px;outline:none;background:transparent;" onkeydown="if(event.key===\'Enter\'){PanelUsuario.enviarComentarioFB(\'' + id + '\')}">' +
            '<button onclick="PanelUsuario.enviarComentarioFB(\'' + id + '\')" style="background:var(--purpura-ia);color:#fff;border:none;padding:8px 16px;border-radius:999px;font-weight:600;font-size:13px;cursor:pointer;white-space:nowrap;transition:background 0.2s;">Publicar</button>' +
            '</div></div>' +
            '</article>';
    },

    moverCarrusel: function(id, dir) {
        var track = document.getElementById('carruselTrack-' + id);
        if (!track) return;
        track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
    },
    actualizarDotsCarrusel: function(track) {
        var index = Math.round(track.scrollLeft / track.clientWidth);
        var dots = track.parentElement.querySelectorAll('.feed-post-carousel-dots .dot');
        dots.forEach(function(d, i) { d.classList.toggle('active', i === index); });
    },

    // === FEED === [FASE 4 - Feed Social / FASE 8 - Feed Algorítmico]
    feedPagina: 1,
    feedTamanoPagina: 6, // antes 10: con 6 el pie de página queda a unas 4 pantallas (BITACORA-MURO-Y-AYUDA.md)
    autoresCacheGlobal: {},
    
    obtenerAutor: async function(uid) {
        if (!uid) return null;
        if (this.autoresCacheGlobal[uid]) return this.autoresCacheGlobal[uid];
        if (usuarioActual && usuarioActual.id === uid) { this.autoresCacheGlobal[uid] = usuarioActual; return usuarioActual; }
        var { data: u } = await supabase.from('perfiles_publicos').select('nombres, apellidos, foto_perfil').eq('id', uid).maybeSingle();
        if (u) this.autoresCacheGlobal[uid] = u;
        return u;
    },
    
    obtenerBloqueados: async function() {
        if (!usuarioActual) return [];
        if (this._bloqueadosCache) return this._bloqueadosCache;
        try {
            var { data } = await supabase.from('bloqueados').select('bloqueado_id').eq('bloqueador_id', usuarioActual.id);
            this._bloqueadosCache = (data || []).map(function(b) { return b.bloqueado_id; });
        } catch (e) { this._bloqueadosCache = []; }
        return this._bloqueadosCache;
    },

    obtenerFeedCombinado: async function(desde, tamano) {
        var limiteBusqueda = desde + tamano + 20;
        var items = [];
        var bloqueados = await this.obtenerBloqueados();
        try {
            var { data: productos, error: errProd } = await supabase.from('productos').select('*').eq('estado', 'aprobado').order('created_at', { ascending: false }).limit(limiteBusqueda);
            if (errProd) throw errProd;
            (productos || []).forEach(function(p) { if (bloqueados.indexOf(p.usuario_id) === -1) items.push({ tipo: 'original', fecha: p.created_at, producto: p }); });
        } catch (e) { console.warn('No se pudieron cargar productos:', e); }
        try {
            var { data: reposts, error: errRep } = await supabase.from('reposts').select('id, usuario_id, producto_id, created_at, comentario').order('created_at', { ascending: false }).limit(limiteBusqueda);
            if (errRep) throw errRep;
            if (reposts && reposts.length) {
                var idsProductos = reposts.map(function(r) { return r.producto_id; }).filter(Boolean);
                if (idsProductos.length) {
                    var { data: productosRepost } = await supabase.from('productos').select('*').in('id', idsProductos).eq('estado', 'aprobado');
                    var mapaProductos = {};
                    (productosRepost || []).forEach(function(p) { mapaProductos[p.id] = p; });
                    reposts.forEach(function(r) {
                        var prod = mapaProductos[r.producto_id];
                        if (prod && bloqueados.indexOf(r.usuario_id) === -1 && bloqueados.indexOf(prod.usuario_id) === -1) items.push({ tipo: 'repost', fecha: r.created_at, producto: prod, resharerUid: r.usuario_id, comentario: r.comentario });
                    });
                }
            }
        } catch (e) { console.warn('No se pudieron cargar los compartidos:', e); }
        items.sort(function(a, b) { return new Date(b.fecha) - new Date(a.fecha); });
        return items.slice(desde, desde + tamano);
    },

    renderItemsFeed: async function(items) {
        var html = '';
        var idsVistos = [];
        var idsProductosLote = items.map(function(it) { return it.producto && it.producto.id; }).filter(Boolean);
        // Antes los autores (y los que compartieron) se pedían UNO POR UNO dentro del bucle, esperando cada respuesta.
        // Ahora se piden todos a la vez, junto con los "me gusta", y el bucle solo usa lo ya traído.
        var idsAutores = [];
        var self = this;
        items.forEach(function(it) {
            [it.producto && it.producto.usuario_id, it.tipo === 'repost' ? it.resharerUid : null].forEach(function(id) {
                if (id && idsAutores.indexOf(id) === -1) idsAutores.push(id);
            });
        });
        var lotes = await Promise.all([this.obtenerMisLikes(idsProductosLote)].concat(idsAutores.map(function(id) {
            return self.obtenerAutor(id).catch(function() { return null; });
        })));
        var misLikes = lotes[0];
        var autoresMapa = {};
        idsAutores.forEach(function(id, k) { autoresMapa[id] = lotes[k + 1] || null; });
        for (var i = 0; i < items.length; i++) {
            var entry = items[i];
            var autor = autoresMapa[entry.producto.usuario_id] || null;
            if (entry.producto.id) idsVistos.push(entry.producto.id);
            var yaLike = misLikes.indexOf(entry.producto.id) !== -1;
            if (entry.tipo === 'repost') {
                var resharer = autoresMapa[entry.resharerUid] || null;
                var nombreResharer = resharer ? ((resharer.nombres || '') + ' ' + (resharer.apellidos || '')).trim() : 'Alguien';
                html += '<div class="feed-repost-wrapper"><div class="feed-repost-header">🔄 <strong>' + this.escHtml(nombreResharer) + '</strong> compartió esto · ' + this.tiempoRelativo(entry.fecha) + (entry.comentario ? '<div style="margin-top:6px;color:var(--texto-principal);font-size:14px;">' + this.escHtml(entry.comentario) + '</div>' : '') + '</div>' + this.renderPost(entry.producto, autor, yaLike) + '</div>';
            } else {
                html += this.renderPost(entry.producto, autor, yaLike);
            }
        }
        if (idsVistos.length) this.registrarVistas(items.map(function(it) { return it.producto; }));
        return html;
    },

    obtenerMisLikes: async function(idsProductos) {
        if (!usuarioActual || !idsProductos.length) return [];
        try {
            var { data } = await supabase.from('likes').select('producto_id').eq('usuario_id', usuarioActual.id).in('producto_id', idsProductos);
            return (data || []).map(function(l) { return l.producto_id; });
        } catch (e) { return []; }
    },

    registrarVistas: function(items) {
        items.forEach(function(item) {
            if (!item.id) return;
            supabase.from('productos').update({ vistas: (item.vistas || 0) + 1 }).eq('id', item.id).then(function() {}, function() {});
        });
    },

    // Pide a Supabase UNA página del muro, ya mezclada (publicaciones + compartidos), sin bloqueados y con el total.
    // Usa la función SQL feed_muro (ver SQL-FEED-MURO.sql). Devuelve { items, total } o null si la función no existe todavía.
    obtenerPaginaFeed: async function(pagina) {
        var desde = (pagina - 1) * this.feedTamanoPagina;
        try {
            var { data, error } = await supabase.rpc('feed_muro', { p_desde: desde, p_cantidad: this.feedTamanoPagina });
            if (error) throw error;
            var filas = (data && data.items) || [];
            var total = (data && typeof data.total === 'number') ? data.total : 0;
            var ids = [];
            filas.forEach(function(f) { if (ids.indexOf(f.producto_id) === -1) ids.push(f.producto_id); });
            var mapa = {};
            if (ids.length) {
                var { data: prods, error: errP } = await supabase.from('productos').select('*').in('id', ids);
                if (errP) throw errP;
                (prods || []).forEach(function(p) { mapa[String(p.id)] = p; });
            }
            var items = [];
            filas.forEach(function(f) {
                var prod = mapa[String(f.producto_id)];
                if (!prod) return;
                if (f.tipo === 'repost') items.push({ tipo: 'repost', fecha: f.fecha, producto: prod, resharerUid: f.resharer_uid, comentario: f.comentario });
                else items.push({ tipo: 'original', fecha: f.fecha, producto: prod });
            });
            return { items: items, total: total };
        } catch (e) {
            console.warn('feed_muro no está disponible; se usa el método anterior (solo Anterior / Siguiente):', e);
            return null;
        }
    },

    // Botones de página del muro. Mismo aspecto que el Paginador del catálogo. Con total conocido muestra números
    // (con "…" si son muchos); sin total (método anterior) solo Anterior / Siguiente.
    renderPaginacionFeed: function(pagina, totalPaginas, hayMas) {
        var base = 'padding:8px 12px;border-radius:8px;border:1px solid #E5E7EB;background:white;cursor:pointer;';
        var sinTotal = (totalPaginas === null);
        if (sinTotal ? (pagina === 1 && !hayMas) : (totalPaginas <= 1)) return '';
        var ultima = sinTotal ? null : totalPaginas;
        var h = '<nav class="paginacion" aria-label="Paginación del muro" style="display:flex;justify-content:center;align-items:center;gap:6px;margin:20px 0;flex-wrap:wrap;">';
        h += '<button type="button" ' + (pagina === 1 ? 'disabled ' : '') + 'onclick="PanelUsuario.irAPaginaFeed(' + (pagina - 1) + ')" style="' + base + (pagina === 1 ? 'opacity:0.4;' : '') + '">← Anterior</button>';
        if (!sinTotal) {
            var mostrar = [];
            for (var i = 1; i <= ultima; i++) {
                if (i === 1 || i === ultima || Math.abs(i - pagina) <= 2) mostrar.push(i);
            }
            var previo = 0;
            mostrar.forEach(function(i) {
                if (previo && i - previo > 1) h += '<span style="padding:0 4px;color:#6B7280;">…</span>';
                var act = (i === pagina);
                h += '<button type="button" ' + (act ? 'aria-current="page" ' : '') + 'onclick="PanelUsuario.irAPaginaFeed(' + i + ')" style="padding:8px 12px;border-radius:8px;border:1px solid ' + (act ? '#7C3AED' : '#E5E7EB') + ';background:' + (act ? '#7C3AED' : 'white') + ';color:' + (act ? 'white' : '#111827') + ';font-weight:' + (act ? '700' : '400') + ';cursor:pointer;">' + i + '</button>';
                previo = i;
            });
        } else {
            h += '<span style="padding:0 8px;color:#6B7280;font-size:14px;">' + pagina + '</span>';
        }
        var sinSiguiente = sinTotal ? !hayMas : (pagina >= ultima);
        h += '<button type="button" ' + (sinSiguiente ? 'disabled ' : '') + 'onclick="PanelUsuario.irAPaginaFeed(' + (pagina + 1) + ')" style="' + base + (sinSiguiente ? 'opacity:0.4;' : '') + '">Siguiente →</button>';
        return h + '</nav>';
    },

    // Cambia de página y sube al inicio del muro (como hace el catálogo).
    irAPaginaFeed: async function(n) {
        await this.cargarFeed(n);
        var c = document.getElementById('userFeedContainer');
        if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    // pagina (opcional, desde 1). Sin argumento carga la primera página: así la llaman publicar, bloquear, "Volver al inicio", etc.
    // === CACHÉ DEL MURO (solo la 1.ª carga tras abrir/refrescar el panel) ===
    // Se guarda el HTML de la página 1 del muro; al refrescar se pinta al instante y luego se reemplaza por lo nuevo.
    _primerFeed: true,
    _claveCacheFeed: function() { return (typeof usuarioActual !== 'undefined' && usuarioActual && usuarioActual.id) ? 'remarket_feed_cache_p' + this.feedTamanoPagina + '_' + usuarioActual.id : null; }, // el tamaño va en la clave: al cambiarlo no se reutiliza el HTML guardado con otro tamaño
    _leerCacheFeed: function() {
        try {
            var k = this._claveCacheFeed(); if (!k) return null;
            var c = JSON.parse(localStorage.getItem(k) || 'null');
            if (!c || !c.html || (Date.now() - c.t) > 24 * 60 * 60 * 1000) return null; // máximo 24 h
            return c.html;
        } catch (e) { return null; }
    },
    _guardarCacheFeed: function(html) {
        try {
            var k = this._claveCacheFeed(); if (!k) return;
            if (!html || html.length > 400000) { localStorage.removeItem(k); return; }
            localStorage.setItem(k, JSON.stringify({ t: Date.now(), html: html }));
        } catch (e) { /* sin espacio o bloqueado: simplemente no se guarda */ }
    },
    limpiarCacheFeed: function() {
        try {
            Object.keys(localStorage).forEach(function(k) { if (k.indexOf('remarket_feed_cache_') === 0) localStorage.removeItem(k); });
        } catch (e) {}
    },

    cargarFeed: async function(pagina) {
        pagina = (typeof pagina === 'number' && pagina >= 1) ? Math.floor(pagina) : 1;
        var container = document.getElementById('userFeedContainer');
        if (!container) return;
        if (this._scrollObserver) this._scrollObserver.disconnect();
        var tamano = this.feedTamanoPagina;
        // Solo la primera carga (al abrir o refrescar) usa la copia guardada; publicar, bloquear, cambiar de página, etc. no.
        var usarCache = (pagina === 1 && this._primerFeed);
        this._primerFeed = false;
        var htmlPintado = usarCache ? this._leerCacheFeed() : null;
        if (htmlPintado) container.innerHTML = htmlPintado;
        else container.innerHTML = '<div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando publicaciones...</p></div>';
        try {
            var res = await this.obtenerPaginaFeed(pagina);
            var totalPaginas = null, hayMas = false;
            if (res) {
                totalPaginas = Math.max(1, Math.ceil(res.total / tamano));
                if (pagina > totalPaginas) { return this.cargarFeed(totalPaginas); } // p. ej. se borraron publicaciones y esa página ya no existe
            } else {
                var combinado = await this.obtenerFeedCombinado((pagina - 1) * tamano, tamano + 1);
                hayMas = combinado.length > tamano;
                res = { items: combinado.slice(0, tamano), total: null };
            }
            this.feedPagina = pagina;
            if (!res.items.length) {
                if (pagina === 1) this._guardarCacheFeed(null);
                if (window._resolverFeedListo) window._resolverFeedListo();
                container.innerHTML = '<div class="feed-empty"><div style="font-size:48px;margin-bottom:12px;">📭</div><h3 style="color:var(--texto-principal);margin-bottom:8px;">No hay publicaciones aún</h3><p>Sé el primero en publicar en tu zona.</p><button class="btn-publicar" style="margin-top:16px;" onclick="PanelUsuario.abrirModalPublicar()">📦 Publicar ahora</button></div>';
                return;
            }
            var html = await this.renderItemsFeed(res.items);
            var htmlFinal = html + this.renderPaginacionFeed(pagina, totalPaginas, hayMas);
            if (pagina === 1) this._guardarCacheFeed(htmlFinal);
            // Si se pintó la copia, no se pisa mientras la persona escribe algo dentro del muro, ni si no cambió nada.
            var activo = document.activeElement;
            var escribiendo = !!(htmlPintado && activo && container.contains(activo) && /^(INPUT|TEXTAREA)$/.test(activo.tagName));
            if (!escribiendo && htmlFinal !== htmlPintado) container.innerHTML = htmlFinal;
            if (window._resolverFeedListo) window._resolverFeedListo();
        } catch (e) {
            console.warn('Error cargando feed:', e);
            if (window._resolverFeedListo) window._resolverFeedListo();
            if (htmlPintado) return; // se queda la copia guardada en vez de un mensaje de error
            container.innerHTML = '<div class="feed-empty"><p>No se pudieron cargar las publicaciones.</p><button class="btn-publicar" onclick="PanelUsuario.cargarFeed()">Reintentar</button></div>';
        }
    },


    // === TENDENCIAS === [FASE 8 - Personalización Inteligente]
    cargarTendencias: async function() {
        var el = document.getElementById('tendenciasContent');
        try {
            var { data, error } = await supabase.from('productos').select('id, titulo, vistas, num_vistas, views, created_at').order('created_at', { ascending: false }).limit(3);
            if (error || !data || !data.length) {
                var res2 = await supabase.from('productos').select('id, titulo, created_at').limit(3);
                data = res2.data || [];
            }
            if (data.length) data.sort(function(a, b) { return (b.vistas || b.num_vistas || b.views || 0) - (a.vistas || a.num_vistas || a.views || 0); });
            if (!data.length) {
                el.innerHTML = '<p style="font-size:13px;color:var(--texto-terciario);">Sin tendencias aún</p>';
                return;
            }
            el.innerHTML = data.map(function(p, i) {
                var v = p.vistas || p.num_vistas || p.views || 0;
                return '<div class="trend-item"><div class="trend-rank">' + (i + 1) + '</div><div class="trend-info"><div class="trend-name">' + PanelUsuario.escHtml(p.titulo) + '</div><div class="trend-views">👁️ ' + v + ' vistas</div></div></div>';
            }).join('');
        } catch (e) {
            el.innerHTML = '<p style="font-size:13px;color:var(--texto-terciario);">Sin tendencias aún</p>';
        }
    },

    // === MENÚ CLICK === [FASE 2.1 - Navegación Menú Lateral]
    menuClick: function(action) {
        document.querySelectorAll('.user-menu-item').forEach(function(el) { el.classList.remove('active'); });
        var btn = document.querySelector('.user-menu-item[data-action="' + action + '"]');
        if (btn) btn.classList.add('active');
        this.cerrarMenuMobile();
        // Semáforo: entrar a Mensajes enciende la página y minimiza la ventana; salir de Mensajes libera el chat y minimiza la ventana (no se abre sola)
        var veniaDeMensajes = this._seccionActual === 'mensajes';
        this._seccionActual = action;
        if (action !== 'mensajes' && veniaDeMensajes) this.activarVista('ninguna');
        // Al cambiar de sección se vuelve arriba: si la página estaba bajada (por haber mirado el muro), el contenido nuevo es más corto
        // y quedaba fuera de pantalla, y había que subir a mano para ver el buscador, la lista, etc.
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
        if (action === 'inicio') this.cargarFeed();
        else if (action === 'perfil') this.cargarMiPerfilFB();
        else if (action === 'publicaciones') this.cargarMisPublicaciones();
        else if (action === 'buscarpersonas') this.cargarBuscarPersonas();
        else if (action === 'mensajes') this.activarVista('pagina');
        else if (action === 'favoritos') this.cargarFavoritos();
        else if (action === 'bloqueados') this.cargarBloqueados();
        else if (action === 'config') this.abrirModalConfiguracion();
    },

    // === MIS PUBLICACIONES (Publicadas + Borradores) ===
    renderTarjetaAdminPublicacion: function(p, esBorrador) {
        var estadoBadge = { aprobado: '✅ Aprobada', pendiente: '⏳ Pendiente', borrador: '💾 Borrador' };
        var foto = (p.fotos && p.fotos[0]) ? p.fotos[0] : '';
        var alertas = [];
        if (p.nivel_alerta_ocr === 'medio' || p.nivel_alerta_ocr === 'alto') alertas.push((p.nivel_alerta_ocr === 'alto' ? '🔴' : '🟡') + ' Posible contacto externo');
        if (p.nivel_alerta_legal === 'medio' || p.nivel_alerta_legal === 'alto') alertas.push((p.nivel_alerta_legal === 'alto' ? '🔴' : '🟡') + ' Revisar contenido');
        var alertaHtml = alertas.length ? '<div style="font-size:11px;color:#B45309;margin-top:2px;">' + alertas.join(' · ') + '</div>' : '';
        return '<div style="display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--borde);border-radius:10px;margin-bottom:10px;">' +
            (foto ? '<img src="' + this.escHtml(foto) + '" style="width:60px;height:60px;object-fit:cover;border-radius:8px;flex-shrink:0;">' : '<div style="width:60px;height:60px;border-radius:8px;background:var(--fondo-terciario);display:flex;align-items:center;justify-content:center;flex-shrink:0;">📷</div>') +
            '<div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + this.escHtml(p.titulo || 'Sin título') + '</div>' +
            '<div style="font-size:12px;color:var(--texto-secundario);">' + (estadoBadge[p.estado] || p.estado) + (p.precio ? ' · S/ ' + p.precio : '') + '</div>' + alertaHtml + '</div>' +
            '<div style="display:flex;gap:6px;flex-shrink:0;">' +
            (esBorrador ? '<button class="btn-auth" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.publicarBorrador(\'' + p.id + '\')">📤 Publicar</button>' : '') +
            '<button class="btn-auth" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.verVistaPreviaPublicacion(\'' + p.id + '\')">' + eBP('vistaPrevia') + '</button>' +
            '<button class="btn-auth" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.editarPublicacion(\'' + p.id + '\')">✏️ Editar</button>' +
            '<button class="btn-cancelar" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.eliminarPublicacionPropia(\'' + p.id + '\')">🗑️</button>' +
            '</div></div>';
    },
    // Vista previa de solo lectura de una publicación ya existente (o borrador), sin entrar a editarla.
    verVistaPreviaPublicacion: function(id) {
        var p = (this._cacheAdminPublicaciones || {})[id];
        if (!p) { this.mostrarToast('😕 No se pudo cargar la vista previa.'); return; }
        var modal = document.getElementById('modalVistaPreviaExistente');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'modalVistaPreviaExistente';
            modal.className = 'modal-overlay';
            document.body.appendChild(modal);
        }
        var nombreCompleto = ((usuarioActual.nombres || '') + ' ' + (usuarioActual.apellidos || '')).trim() || tBP('usuario');
        var fotos = p.fotos || [];
        var imagenHtml = fotos.length ? '<img src="' + this.escHtml(fotos[0]) + '" style="width:100%;max-height:260px;object-fit:cover;border-radius:8px;">' : '<div class="preview-compartir-imagen">📷</div>';
        var precioTexto = p.precio ? 'S/ ' + p.precio : (p.modalidad ? p.modalidad.charAt(0).toUpperCase() + p.modalidad.slice(1) : '');
        modal.innerHTML = '<div class="modal-content" style="max-width:480px;padding:20px;">' +
            '<button class="modal-close-btn" onclick="PanelUsuario.cerrarVistaPreviaPublicacion()">&times;</button>' +
            '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:10px;">👁️ <strong style="color:var(--texto-principal);">Vista previa</strong> — así la ven los demás usuarios.</div>' +
            '<div class="preview-compartir">' +
                '<div class="preview-compartir-header">' +
                    '<div class="preview-compartir-avatar">' + this.escHtml(nombreCompleto.charAt(0).toUpperCase()) + '</div>' +
                    '<div><div class="preview-compartir-nombre">' + this.escHtml(nombreCompleto) + '</div><div class="preview-compartir-fecha">' + this.escHtml(precioTexto) + '</div></div>' +
                '</div>' +
                '<div class="preview-compartir-body">' +
                    '<div class="preview-compartir-titulo">' + this.escHtml(p.titulo || 'Sin título') + '</div>' +
                    '<div class="preview-compartir-desc">' + this.escHtml(p.descripcion || '') + '</div>' +
                '</div>' +
                imagenHtml +
            '</div>' +
            '<div style="display:flex;gap:8px;margin-top:16px;">' +
                '<button class="btn-cancelar" style="flex:1;" onclick="PanelUsuario.cerrarVistaPreviaPublicacion()">Cerrar</button>' +
                '<button class="btn-auth btn-auth-primary" style="flex:1;" onclick="PanelUsuario.cerrarVistaPreviaPublicacion();PanelUsuario.editarPublicacion(\'' + p.id + '\')">✏️ Editar</button>' +
            '</div></div>';
        modal.style.display = 'flex';
    },
    cerrarVistaPreviaPublicacion: function() {
        var modal = document.getElementById('modalVistaPreviaExistente');
        if (modal) modal.style.display = 'none';
    },
    renderListaAdminPublicaciones: function(productos) {
        productos = productos || [];
        this._cacheAdminPublicaciones = {};
        var self2 = this;
        productos.forEach(function(p) { self2._cacheAdminPublicaciones[p.id] = p; });
        var borradores = productos.filter(function(p) { return p.estado === 'borrador'; });
        var publicadas = productos.filter(function(p) { return p.estado !== 'borrador'; });
        var self = this;
        var html = '<div style="max-width:600px;margin:0 auto;padding:16px;">';
        html += '<h3 style="margin-bottom:12px;">📦 Publicaciones (' + publicadas.length + ')</h3>';
        html += publicadas.length ? publicadas.map(function(p) { return self.renderTarjetaAdminPublicacion(p, false); }).join('') : '<div style="color:var(--texto-secundario);font-size:13px;margin-bottom:16px;">Aún no tienes publicaciones.</div>';
        if (borradores.length) {
            html += '<h3 style="margin:24px 0 12px;">💾 Borradores (' + borradores.length + ')</h3>';
            html += borradores.map(function(p) { return self.renderTarjetaAdminPublicacion(p, true); }).join('');
        }
        html += '</div>';
        return html;
    },
    cargarMisPublicaciones: async function() {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var container = document.getElementById('userFeedContainer');
        if (this._scrollObserver) this._scrollObserver.disconnect();
        container.innerHTML = '<div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando tus publicaciones...</p></div>';
        try {
            var { data: productos, error } = await supabase.from('productos').select('*').eq('usuario_id', usuarioActual.id).order('created_at', { ascending: false });
            if (error) throw error;
            container.innerHTML = this.renderListaAdminPublicaciones(productos);
        } catch (e) {
            container.innerHTML = '<div class="feed-empty"><p>No se pudieron cargar tus publicaciones.</p></div>';
        }
    },

    publicarBorrador: async function(productoId) {
        try {
            var { error } = await supabase.from('productos').update({ estado: 'aprobado' }).eq('id', productoId);
            if (error) throw error;
            this.mostrarToast('✅ Publicación activada');
            this.cargarMisPublicaciones();
        } catch (e) {
            this.mostrarToast('Error al publicar: ' + (e.message || 'intenta de nuevo'));
        }
    },

    eliminarPublicacionPropia: async function(productoId) {
        var seguro = confirm('¿Seguro que quieres eliminar esta publicación? No se puede deshacer.');
        if (!seguro) return;
        try {
            var { error } = await supabase.from('productos').delete().eq('id', productoId);
            if (error) throw error;
            this.mostrarToast('🗑️ Publicación eliminada');
            this.cargarMisPublicaciones();
        } catch (e) {
            this.mostrarToast('Error al eliminar: ' + (e.message || 'intenta de nuevo'));
        }
    },

    // === BUSCAR PERSONAS (sección dedicada del Panel de Usuario) ===
    // Usa el mismo motor (buscarUsuariosPorNombre) que Compartir, Nuevo mensaje y el Chat/buscador principal.
    cargarBuscarPersonas: function() {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var container = document.getElementById('userFeedContainer');
        if (this._scrollObserver) this._scrollObserver.disconnect();
        container.innerHTML =
            '<div style="max-width:600px;margin:0 auto;padding:16px;">' +
            '<h3 style="margin-bottom:12px;">' + eBP('titulo') + '</h3>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
                '<button type="button" id="filtroZona-local-panelPersonas" data-nivel="local" data-contexto="panelPersonas" class="compartir-filtro-zona" onclick="PanelUsuario.buscarEnPanelPersonas(null,\'local\')">' + eBP('zLocal') + '</button>' +
                '<button type="button" id="filtroZona-regional-panelPersonas" data-nivel="regional" data-contexto="panelPersonas" class="compartir-filtro-zona" onclick="PanelUsuario.buscarEnPanelPersonas(null,\'regional\')">' + eBP('zRegional') + '</button>' +
                '<button type="button" id="filtroZona-pais-panelPersonas" data-nivel="pais" data-contexto="panelPersonas" class="compartir-filtro-zona" onclick="PanelUsuario.buscarEnPanelPersonas(null,\'pais\')">' + eBP('zPais') + '</button>' +
            '</div>' +
            '<input type="search" id="panelPersonasBuscarInput" name="buscar-personas-panel" class="form-input" placeholder="' + eBP('placeholder') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" data-protonpass-ignore="true" oninput="PanelUsuario.onBuscarPanelPersonasInput(this.value)">' +
            '<div id="panelPersonasResultados" style="margin-top:16px;"></div>' +
            '</div>';
        this._pintarVacioPanelPersonas(document.getElementById('panelPersonasResultados'));
        this._cargarConteosZonaPanelPersonas();
    },
    // Pone cuántas personas hay en cada zona dentro de los botones ("📍 Local (12)"), para que quien no sabe usar la búsqueda vea sus opciones.
    // Si no se puede contar (sin localidad, sin datos), el botón queda como siempre.
    _cargarConteosZonaPanelPersonas: async function() {
        if (typeof MotorBusquedaPersonasDatos === 'undefined' || typeof MotorBusquedaPersonasDatos.conteos !== 'function') return;
        try {
            var c = await MotorBusquedaPersonasDatos.conteos({ supabase: supabase, yo: usuarioActual });
            if (!c) return;
            ['local', 'regional', 'pais'].forEach(function(nivel) {
                var b = document.getElementById('filtroZona-' + nivel + '-panelPersonas'); // la pantalla pudo cambiar mientras se leía
                if (!b || typeof c[nivel] !== 'number') return;
                if (b.dataset.base === undefined) b.dataset.base = b.textContent;
                b.innerHTML = PanelUsuario.escHtml(b.dataset.base) + ' <span class="conteo-zona">(' + c[nivel] + ')</span>';
            });
        } catch (e) { console.warn('No se pudieron contar las personas por zona:', e); }
    },
    // Estado sin búsqueda: una línea de ayuda y búsquedas para tocar, armadas con lo que hay publicado (cada una con cuántas personas da).
    _pintarVacioPanelPersonas: function(el) {
        if (!el) return;
        el.innerHTML = '<div style="color:var(--texto-secundario);font-size:13px;text-align:center;padding:20px 20px 8px;">' + eBP('ayuda') + '</div>' +
            '<div id="panelPersonasSugerencias" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:0 12px 16px;"></div>';
        this._cargarSugerenciasPanelPersonas();
    },
    _estiloBotonPanelPersonas: '', // el aspecto está en la clase .opcion-busqueda (css/estilos.css)
    _cargarSugerenciasPanelPersonas: async function() {
        var self = this;
        if (typeof MotorBusquedaPersonasDatos === 'undefined' || typeof MotorBusquedaPersonasDatos.sugerencias !== 'function' || typeof InterpreteBusquedaPersonas === 'undefined') return;
        try {
            var lista = await MotorBusquedaPersonasDatos.sugerencias({ supabase: supabase, yo: usuarioActual });
            var el = document.getElementById('panelPersonasSugerencias'); // la pantalla pudo cambiar mientras se leía
            if (!el || !lista || !lista.length) return;
            this._sugerenciasPanelPersonas = lista;
            el.innerHTML = lista.map(function(sg, i) {
                return '<button type="button" class="opcion-busqueda" onclick="PanelUsuario.usarSugerenciaPanelPersonas(' + i + ')">' + self.escHtml(sg.etiqueta) + ' <span class="conteo-opcion">(' + sg.total + ')</span></button>';
            }).join('');
        } catch (e) { console.warn('No se pudieron armar las sugerencias de búsqueda de personas:', e); }
    },
    usarSugerenciaPanelPersonas: function(i) {
        var sg = (this._sugerenciasPanelPersonas || [])[i];
        if (!sg) return;
        var inputEl = document.getElementById('panelPersonasBuscarInput');
        if (inputEl) inputEl.value = sg.texto;
        this.buscarEnPanelPersonas(sg.texto);
    },
    // Botón de "Pero puedo mostrarte": vuelve a buscar con la ficha que armó el motor (zona más amplia, sin el precio, otra lectura...).
    usarAlternativaPanelPersonas: function(i) {
        var alt = (this._alternativasPanelPersonas || [])[i];
        if (!alt || !alt.ficha) return;
        if (alt.tipo === 'ampliar' || alt.id === 'zona' || alt.id === 'lugar') {
            document.querySelectorAll('.compartir-filtro-zona[data-contexto="panelPersonas"]').forEach(function(b) { b.classList.remove('activo'); });
            var btn = alt.tipo === 'ampliar' ? document.getElementById('filtroZona-' + alt.zona + '-panelPersonas') : null;
            if (btn) btn.classList.add('activo');
        }
        var inputEl = document.getElementById('panelPersonasBuscarInput');
        this.buscarEnPanelPersonas(inputEl ? inputEl.value : '', null, alt.ficha);
    },
    onBuscarPanelPersonasInput: function(valor) {
        clearTimeout(this._debouncePanelPersonas);
        this._debouncePanelPersonas = setTimeout(function() { PanelUsuario.buscarEnPanelPersonas(valor); }, 350);
    },
    buscarEnPanelPersonas: async function(valorForzado, nivelClickeado, fichaForzada) {
        var inputEl = document.getElementById('panelPersonasBuscarInput');
        if (nivelClickeado) {
            var btn = document.getElementById('filtroZona-' + nivelClickeado + '-panelPersonas');
            var yaActivo = btn && btn.classList.contains('activo');
            document.querySelectorAll('.compartir-filtro-zona[data-contexto="panelPersonas"]').forEach(function(b) { b.classList.remove('activo'); });
            if (btn && !yaActivo) btn.classList.add('activo');
        }
        var texto = (valorForzado !== null && valorForzado !== undefined) ? valorForzado : (inputEl ? inputEl.value : '');
        var nivelZona = this._obtenerNivelZonaActivo('panelPersonas');
        var resultadosEl = document.getElementById('panelPersonasResultados');
        if (!resultadosEl) return;
        if (!texto.trim() && !nivelZona && !fichaForzada) {
            this._pintarVacioPanelPersonas(resultadosEl);
            return;
        }
        resultadosEl.innerHTML = '<div style="text-align:center;padding:20px;"><div class="search-loading-spinner" style="margin:0 auto;"></div></div>';
        // Motor nuevo (intérprete + plan + datos). Si no está cargado o falla, buscarUsuariosPorNombre usa la búsqueda de siempre.
        var motorListo = typeof MotorBusquedaPersonasDatos !== 'undefined' && typeof MotorBusquedaPersonas !== 'undefined' && typeof InterpreteBusquedaPersonas !== 'undefined';
        var usuarios = await this.buscarUsuariosPorNombre(texto, nivelZona, motorListo, { ficha: fichaForzada || null, canal: 'panelPersonas' });
        if (usuarios && usuarios.descartada) return; // llegó tarde: ya hay una búsqueda más nueva
        if (usuarios && usuarios.motor) { this._pintarResultadoMotorPanelPersonas(usuarios, resultadosEl); return; }
        if (usuarios && usuarios.length) {
            this._renderTarjetasPanelPersonas(usuarios, resultadosEl);
            return;
        }
        // Sin coincidencia exacta por nombre: si escribiste algo, le pedimos ayuda a la IA
        // (entiende frases como "alguien de tecnología en mi zona") en vez de solo decir "no encontré nada".
        if (texto.trim()) {
            resultadosEl.innerHTML = '<div class="user-picker-empty">' + eBP('pensando') + '</div>';
            var resultado = await this.consultarAsistenteCompartir(texto, null);
            if (resultado.tipo === 'mensaje') {
                resultadosEl.innerHTML = '<div class="user-picker-empty">🤖 ' + this.escHtml(resultado.valor) + '</div>';
                return;
            }
            var categoriaDetectada = resultado.categoria;
            var nivelZonaIA = resultado.nivel_zona || nivelZona;
            if (nivelZonaIA && !usuarioActual.localidad_id) {
                resultadosEl.innerHTML = '<div class="user-picker-empty">' + eBP('sinLoc') + '</div>';
                return;
            }
            var candidatos = await this.buscarUsuariosCompartir(categoriaDetectada, nivelZonaIA);
            var NOMBRES_NIVEL = { local: tBP('nvLocal'), regional: tBP('nvRegional'), pais: tBP('nvPais') };
            var etiquetaZona = nivelZonaIA ? NOMBRES_NIVEL[nivelZonaIA] : null;
            var etiqueta = categoriaDetectada && etiquetaZona ? tBP('intInDe', { x: categoriaDetectada, y: etiquetaZona })
                : categoriaDetectada ? tBP('intIn', { x: categoriaDetectada })
                : etiquetaZona ? tBP('deZona', { x: etiquetaZona }) : tBP('segunBusq');
            if (candidatos && candidatos.length) {
                resultadosEl.innerHTML = '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:8px;">' + eBP('sinNombre', { x: etiqueta }) + '</div>';
                this._renderTarjetasPanelPersonas(candidatos, resultadosEl, true);
                return;
            }
            resultadosEl.innerHTML = '<div class="user-picker-empty">' + eBP('todaviaNo', { x: etiqueta }) + '</div>';
            return;
        }
        resultadosEl.innerHTML = '<div style="color:var(--texto-secundario);font-size:13px;text-align:center;padding:20px;">' + eBP('sinZona') + '</div>';
    },
    // Pinta el resultado del motor nuevo: línea "Entendí…" con etiquetas (✕ quita un criterio), avisos, mensaje y tarjetas.
    _pintarResultadoMotorPanelPersonas: function(lista, el) {
        var self = this, r = lista.motor, h = '';
        this._fichaPanelPersonas = r.ficha || null;
        var plan = r.plan || {};
        var criterios = (plan.criterios || []).filter(function(c) { return c.aplicado; });
        if (criterios.length && (plan.tipo === 'busqueda' || plan.tipo === 'nuevos')) {
            h += '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' + eBP('entendi') + '' +
                criterios.map(function(c) {
                    var quitar = c.id === 'nuevos' ? '' : ' <button type="button" aria-label="' + eBP('quitar') + '" style="border:0;background:transparent;cursor:pointer;padding:0 0 0 2px;color:inherit;" onclick="PanelUsuario.quitarCriterioPanelPersonas(\'' + self.escHtml(c.id) + '\')">✕</button>';
                    return '<span title="' + self.escHtml(c.nota || '') + '" style="border:1px solid var(--borde);border-radius:999px;padding:2px 10px;">' + self.escHtml(c.etiqueta) + quitar + '</span>';
                }).join('') + '</div>';
        }
        (r.avisos || []).forEach(function(a) { h += '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:6px;">ℹ️ ' + self.escHtml(a) + '</div>'; });
        if (!lista.length) {
            h += '<div class="user-picker-empty">' + self.escHtml(r.mensaje || tBP('sinRes')) + '</div>';
            if (r.requiere === 'localidad') h += '<div style="text-align:center;margin-top:8px;"><button type="button" class="btn-auth" style="width:auto;padding:8px 14px;font-size:13px;" onclick="PanelUsuario.abrirModalConfiguracion()">' + eBP('defineLoc') + '</button></div>';
            // Salidas: búsquedas parecidas que sí dan resultados (el motor ya las probó), o ejemplos si no hay ninguna
            var alts = r.alternativas || [];
            this._alternativasPanelPersonas = alts;
            var sinSalida = !alts.length && !r.requiere && plan.tipo !== 'bloqueada';
            if (alts.length) {
                h += (r.guia && r.guia.paso === 'preguntar' ? '' : '<div style="font-size:12px;color:var(--texto-secundario);margin:12px 0 6px;text-align:center;">' + eBP('peroPuedo') + '</div>') +
                    '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">' + alts.map(function(a, i) {
                        return '<button type="button" class="opcion-busqueda" onclick="PanelUsuario.usarAlternativaPanelPersonas(' + i + ')">' + self.escHtml(a.etiqueta) + ' <span class="conteo-opcion">(' + a.total + ')</span></button>';
                    }).join('') + '</div>';
            } else if (sinSalida) {
                h += '<div style="font-size:12px;color:var(--texto-secundario);margin:12px 0 6px;text-align:center;">' + eBP('pruebaEstas') + '</div>' +
                    '<div id="panelPersonasSugerencias" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;"></div>';
            }
            el.innerHTML = h;
            if (sinSalida) this._cargarSugerenciasPanelPersonas();
            return;
        }
        if (r.total > lista.length) h += '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:8px;">' + eBP('mostrando', { x: lista.length, y: r.total }) + '</div>';
        el.innerHTML = h;
        this._renderTarjetasPanelPersonas(lista, el, false);
    },
    // ✕ de una etiqueta: busca otra vez sin ese criterio. Si era la zona o el lugar, también se apaga el botón de zona.
    quitarCriterioPanelPersonas: function(idCriterio) {
        if (!this._fichaPanelPersonas || typeof MotorBusquedaPersonas === 'undefined') return;
        var ficha = MotorBusquedaPersonas.fichaSin(this._fichaPanelPersonas, idCriterio);
        if (idCriterio === 'zona' || idCriterio === 'lugar') document.querySelectorAll('.compartir-filtro-zona[data-contexto="panelPersonas"]').forEach(function(b) { b.classList.remove('activo'); });
        var inputEl = document.getElementById('panelPersonasBuscarInput');
        if (inputEl && ficha.intencion === 'vacia') inputEl.value = '';
        this.buscarEnPanelPersonas(inputEl ? inputEl.value : '', null, ficha);
    },
    // Pinta las tarjetas de resultados de la sección "Buscar Personas" (usadas tanto en la búsqueda directa como en la sugerencia de la IA).
    _renderTarjetasPanelPersonas: function(usuarios, resultadosEl, esSugerenciaIA) {
        var self = this;
        resultadosEl.innerHTML += usuarios.map(function(u) {
            var nombre = u.nombre_completo || ((u.nombres || '') + ' ' + (u.apellidos || '')).trim() || tBP('usuario');
            var inicial = nombre.charAt(0).toUpperCase() || 'U';
            var fotoHtml = self.avatarHtml(u.foto_perfil, nombre, { tam: 48, claseFallback: 'user-picker-avatar', estiloFallbackExtra: 'font-size:18px;' });
            var subtitulo = esSugerenciaIA
                ? '<div style="font-size:12px;color:var(--texto-secundario);">' + eBP('sugerido') + '</div>'
                : '';
            if (u.nombre_usuario) subtitulo += '<div style="font-size:12px;color:var(--texto-secundario);">@' + self.escHtml(u.nombre_usuario) + '</div>';
            (u.ofertas || []).forEach(function(o) {
                var extra = [o.precio != null ? ((o.moneda || '') + ' ' + o.precio).trim() : '', o.ciudad || ''].filter(Boolean).join(' · ');
                subtitulo += '<div style="font-size:12px;color:var(--texto-secundario);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🏷️ ' + self.escHtml(o.titulo || '') + (extra ? ' · ' + self.escHtml(extra) : '') + '</div>';
            });
            return '<div style="display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--borde);border-radius:10px;margin-bottom:10px;">' +
                fotoHtml +
                '<div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;">' + self.escHtml(nombre) + '</div>' + subtitulo + '</div>' +
                '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                '<button class="btn-auth" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.abrirVistaPreviaPersona(\'' + u.id + '\')">' + eBP('vistaPrevia') + '</button>' +
                '<button class="btn-auth" style="width:auto;padding:6px 10px;font-size:12px;" onclick="PanelUsuario.iniciarConversacionDirecta(\'' + u.id + '\')">' + eBP('mensaje') + '</button>' +
                '</div></div>';
        }).join('');
    },

    // === FAVORITOS === [FASE 4.2 / FASE 5 - Guardar en Favoritos]
    cargarFavoritos: async function() {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var container = document.getElementById('userFeedContainer');
        if (this._scrollObserver) this._scrollObserver.disconnect();
        container.innerHTML = '<div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando tus favoritos...</p></div>';
        try {
            var { data: favs, error } = await supabase.from('favoritos').select('producto_id').eq('usuario_id', usuarioActual.id).order('created_at', { ascending: false });
            if (error) throw error;
            if (!favs || !favs.length) {
                container.innerHTML = '<div class="feed-empty"><div style="font-size:48px;margin-bottom:12px;">❤️</div><h3 style="color:var(--texto-principal);margin-bottom:8px;">Aún no tienes favoritos</h3><p>Guarda publicaciones desde el feed con el botón "🔖 Guardar".</p></div>';
                return;
            }
            var ids = favs.map(function(f) { return f.producto_id; });
            var { data: productos } = await supabase.from('productos').select('*').in('id', ids);
            if (!productos || !productos.length) {
                container.innerHTML = '<div class="feed-empty"><p>No se encontraron los productos guardados.</p></div>';
                return;
            }
            var items = productos.map(function(p) { return { tipo: 'original', fecha: p.created_at, producto: p }; });
            var html = await this.renderItemsFeed(items);
            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<div class="feed-empty"><p>No se pudieron cargar tus favoritos.</p></div>';
        }
    },

    // === USUARIOS BLOQUEADOS: ver la lista y desbloquear ===
    cargarBloqueados: async function() {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var container = document.getElementById('userFeedContainer');
        if (this._scrollObserver) this._scrollObserver.disconnect();
        container.innerHTML = '<div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando usuarios bloqueados...</p></div>';
        try {
            var { data: filas, error } = await supabase.from('bloqueados').select('bloqueado_id').eq('bloqueador_id', usuarioActual.id);
            if (error) throw error;
            var titulo = '<h3 style="margin:0 0 4px;color:var(--texto-principal);">🚫 ' + this.escHtml((typeof UI_TRANSLATIONS !== 'undefined' && typeof obtenerIdiomaPreferido === 'function' && UI_TRANSLATIONS[obtenerIdiomaPreferido()] && UI_TRANSLATIONS[obtenerIdiomaPreferido()].menu_bloqueados) || 'Usuarios bloqueados') + '</h3><p style="margin:0 0 14px;font-size:13px;color:var(--texto-secundario);">No ves sus publicaciones. Si desbloqueas a alguien, volverá a aparecer en tu muro.</p>';
            if (!filas || !filas.length) {
                container.innerHTML = '<div class="feed-empty"><div style="font-size:48px;margin-bottom:12px;">🚫</div><h3 style="color:var(--texto-principal);margin-bottom:8px;">No tienes usuarios bloqueados</h3><p>Cuando bloquees a alguien desde el menú ⋯ de una publicación, aparecerá aquí.</p></div>';
                return;
            }
            var ids = filas.map(function(f) { return f.bloqueado_id; });
            var { data: perfiles } = await supabase.from('perfiles_publicos').select('id, nombres, apellidos, foto_perfil').in('id', ids);
            var mapa = {};
            (perfiles || []).forEach(function(p) { mapa[p.id] = p; });
            var self = this;
            var html = ids.map(function(id) {
                var p = mapa[id] || {};
                var nombre = ((p.nombres || '') + ' ' + (p.apellidos || '')).trim() || tBP('usuario');
                var inicial = (nombre.charAt(0) || 'U').toUpperCase();
                var avatar = p.foto_perfil
                    ? '<img src="' + self.escHtml(p.foto_perfil) + '" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0;">'
                    : '<div style="width:44px;height:44px;border-radius:50%;background:#7C3AED;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;">' + self.escHtml(inicial) + '</div>';
                return '<div style="display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--borde);border-radius:10px;margin-bottom:10px;background:#fff;">' + avatar +
                    '<div style="flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + self.escHtml(nombre) + '</div>' +
                    '<button class="btn-auth" style="width:auto;padding:6px 12px;font-size:13px;" onclick="PanelUsuario.desbloquearUsuario(\'' + self.escHtml(id) + '\')">Desbloquear</button></div>';
            }).join('');
            container.innerHTML = '<div style="background:#fff;border-radius:12px;padding:16px;">' + titulo + html + '</div>';
        } catch (e) {
            console.warn('No se pudo cargar la lista de bloqueados:', e);
            container.innerHTML = '<div class="feed-empty"><p>No se pudo cargar la lista de usuarios bloqueados.</p></div>';
        }
    },

    desbloquearUsuario: async function(uid) {
        if (!usuarioActual || !uid) return;
        if (!confirm('¿Desbloquear a este usuario? Volverás a ver sus publicaciones.')) return;
        try {
            // .select() devuelve las filas borradas: si viene vacío, Supabase no permitió el borrado (falta la política DELETE).
            var { data, error } = await supabase.from('bloqueados').delete().eq('bloqueador_id', usuarioActual.id).eq('bloqueado_id', uid).select();
            if (error) throw error;
            if (!data || !data.length) { this.mostrarToast('⚠️ No se pudo desbloquear (permisos en Supabase)'); return; }
            this._bloqueadosCache = null;
            this.limpiarCacheFeed();
            this.mostrarToast('✅ Usuario desbloqueado');
            this.cargarBloqueados();
        } catch (e) {
            console.warn('No se pudo desbloquear:', e);
            this.mostrarToast('⚠️ No se pudo desbloquear');
        }
    },

    // Vista previa rápida de un usuario (avatar, nombre, zona, interés) antes de entrar a su perfil completo.
    // Usada desde los resultados de persona del buscador principal y del chat IA.
    abrirVistaPreviaPersona: async function(id) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var modal = document.getElementById('modalVistaPreviaPersona');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'modalVistaPreviaPersona';
            modal.className = 'modal-overlay';
            document.body.appendChild(modal);
        }
        modal.innerHTML = '<div class="modal-content" style="max-width:340px;padding:24px;text-align:center;">' +
            '<button class="modal-close-btn" onclick="PanelUsuario.cerrarVistaPreviaPersona()">&times;</button>' +
            '<div id="previaPersonaCuerpo"><div class="user-picker-empty">Cargando...</div></div>' +
            '</div>';
        modal.style.display = 'flex';
        try {
            var { data: u, error } = await supabase.from('perfiles_publicos').select('id, nombres, apellidos, localidad_id, categoria, foto_perfil').eq('id', id).maybeSingle();
            if (error || !u) throw error || new Error('Usuario no encontrado');
            var nombre = ((u.nombres || '') + ' ' + (u.apellidos || '')).trim() || tBP('usuario');
            var inicial = nombre.charAt(0).toUpperCase() || 'U';
            var fotoHtml = this.avatarHtml(u.foto_perfil, nombre, { tam: 84, estiloExtra: 'margin:0 auto 12px;', claseFallback: 'user-picker-avatar', estiloFallbackExtra: 'font-size:30px;margin:0 auto 12px;' });
            var localidadTexto = '';
            if (u.localidad_id) {
                var { data: loc } = await supabase.from('localidades').select('nombre, region').eq('id', u.localidad_id).maybeSingle();
                if (loc) localidadTexto = '📍 ' + (loc.nombre || loc.region || '');
            }
            document.getElementById('previaPersonaCuerpo').innerHTML =
                fotoHtml +
                '<div style="font-weight:700;font-size:17px;">' + this.escHtml(nombre) + '</div>' +
                (localidadTexto ? '<div style="color:var(--texto-secundario);font-size:13px;margin-top:4px;">' + this.escHtml(localidadTexto) + '</div>' : '') +
                (u.categoria ? '<div style="color:var(--texto-secundario);font-size:13px;">✨ Interesado en ' + this.escHtml(u.categoria) + '</div>' : '') +
                '<div style="display:flex;gap:8px;margin-top:16px;">' +
                '<button class="btn-auth btn-auth-primary" style="flex:1;" onclick="PanelUsuario.cerrarVistaPreviaPersona();PanelUsuario.cargarPerfilUsuario(\'' + u.id + '\')">Ver perfil</button>' +
                '<button class="btn-auth" style="flex:1;" onclick="PanelUsuario.cerrarVistaPreviaPersona();PanelUsuario.iniciarConversacionDirecta(\'' + u.id + '\')">' + eBP('mensaje') + '</button>' +
                '</div>';
        } catch (e) {
            console.warn('Error cargando vista previa de persona:', e);
            document.getElementById('previaPersonaCuerpo').innerHTML = '<div class="user-picker-empty">😕 No se pudo cargar la vista previa.</div>';
        }
    },
    cerrarVistaPreviaPersona: function() {
        var modal = document.getElementById('modalVistaPreviaPersona');
        if (modal) modal.style.display = 'none';
    },
};
