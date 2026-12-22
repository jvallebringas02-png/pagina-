Object.assign(PanelUsuario, {
    // === PERFIL ESTILO FACEBOOK === [FASE 7 - Perfil de Usuario Completo]
    cargarMiPerfilFB: async function() {
        this.cargarPerfilUsuario(usuarioActual ? usuarioActual.id : null);
    },
    cargarPerfilUsuario: async function(usuarioId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        if (!usuarioId) usuarioId = usuarioActual.id;
        var esMiPerfil = usuarioId === usuarioActual.id;
        this._perfilViendoId = usuarioId;
        var container = document.getElementById('userFeedContainer');
        if (this._scrollObserver) this._scrollObserver.disconnect();
        container.innerHTML = '<div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando perfil...</p></div>';

        try {
            // Perfil propio: se lee la tabla completa (hace falta correo, config. de notificaciones, etc.).
            // Perfil de otra persona: solo los campos públicos, vía la vista perfiles_publicos.
            var tablaPerfil = esMiPerfil ? 'usuarios' : 'perfiles_publicos';
            var { data: usuario, error } = await supabase
                .from(tablaPerfil)
                .select('*')
                .eq('id', usuarioId)
                .single();
            if (error) throw error;

            // Contar publicaciones (solo aprobadas si es el perfil de otra persona)
            var qPublicaciones = supabase.from('productos').select('id', { count: 'exact', head: true }).eq('usuario_id', usuarioId);
            if (!esMiPerfil) qPublicaciones = qPublicaciones.eq('estado', 'aprobado');
            var { count: totalPublicaciones } = await qPublicaciones;

            var { count: totalSeguidores } = await supabase.from('seguidores').select('id', { count: 'exact', head: true }).eq('seguido_id', usuarioId);
            var { count: totalSiguiendo } = await supabase.from('seguidores').select('id', { count: 'exact', head: true }).eq('seguidor_id', usuarioId);

            var { data: productos } = await supabase.from('productos').select('likes_count').eq('usuario_id', usuarioId);
            var totalLikes = (productos || []).reduce(function(sum, p) { return sum + (p.likes_count || 0); }, 0);

            // Tarjeta de Confianza: calificaciones
            var promedioEstrellas = null, totalResenas = 0;
            try {
                var { data: calif } = await supabase.from('calificaciones').select('estrellas').eq('usuario_calificado_id', usuarioId);
                if (calif && calif.length) {
                    totalResenas = calif.length;
                    promedioEstrellas = (calif.reduce(function(s, c) { return s + c.estrellas; }, 0) / totalResenas);
                }
            } catch (e) { /* tabla calificaciones aún no creada en Supabase */ }

            var yaSigo = false;
            if (!esMiPerfil) {
                try {
                    var { data: sig } = await supabase.from('seguidores').select('id').eq('seguidor_id', usuarioActual.id).eq('seguido_id', usuarioId).maybeSingle();
                    yaSigo = !!sig;
                } catch (e) {}
            }

            var nombreCompleto = ((usuario.nombres || '') + ' ' + (usuario.apellidos || '')).trim() || 'Usuario';
            var inicial = nombreCompleto.charAt(0).toUpperCase();
            var fechaRegistro = usuario.created_at ? new Date(usuario.created_at).toLocaleDateString('es-PE', { year: 'numeric', month: 'long' }) : '';
            var fotoPerfil = usuario.foto_perfil || '';
            var fotoPortada = usuario.foto_portada || '';
            var ubicacion = usuario.ciudad ? '📍 ' + usuario.ciudad + (usuario.pais ? ', ' + usuario.pais : '') : '📍 Sin ubicación';
            var nombreUsuarioHandle = '@' + (usuario.nombre_usuario || (usuario.correo_electronico || 'usuario').split('@')[0]);

            var portadaHtml = esMiPerfil
                ? `<div class="perfil-portada" onclick="document.getElementById('inputPortada').click()">
                        ${fotoPortada ? `<img src="${this.escHtml(fotoPortada)}" alt="Portada">` : ''}
                        <div class="perfil-portada-hover">🖼️ Haz clic para cambiar portada</div>
                        <div class="perfil-portada-btn"><i class="fas fa-camera"></i> Editar portada</div>
                        <input type="file" id="inputPortada" accept="image/jpeg,image/png,image/webp" style="display:none;" onchange="PanelUsuario.subirPortada(this.files[0])">
                   </div>`
                : `<div class="perfil-portada">${fotoPortada ? `<img src="${this.escHtml(fotoPortada)}" alt="Portada">` : ''}</div>`;

            var avatarHtml = esMiPerfil
                ? `<div class="perfil-avatar-wrapper">
                        <div class="perfil-avatar">${fotoPerfil ? `<img src="${this.escHtml(fotoPerfil)}" alt="Foto de perfil">` : `<div class="perfil-avatar-text">${this.escHtml(inicial)}</div>`}</div>
                        <div class="perfil-avatar-btn" onclick="event.stopPropagation();document.getElementById('inputFotoPerfil').click()"><i class="fas fa-camera"></i></div>
                        <input type="file" id="inputFotoPerfil" accept="image/jpeg,image/png,image/webp" style="display:none;" onchange="PanelUsuario.subirFotoPerfil(this.files[0])">
                   </div>`
                : `<div class="perfil-avatar-wrapper"><div class="perfil-avatar">${fotoPerfil ? `<img src="${this.escHtml(fotoPerfil)}" alt="Foto de perfil">` : `<div class="perfil-avatar-text">${this.escHtml(inicial)}</div>`}</div></div>`;


            var botonesHtml = esMiPerfil
                ? `<button class="perfil-btn perfil-btn-secondary" onclick="PanelUsuario.editarPerfil()"><i class="fas fa-edit"></i> Editar perfil</button>`
                : `<button class="perfil-btn ${yaSigo ? 'perfil-btn-secondary' : 'perfil-btn-primary'}" id="perfilBtnSeguir" onclick="PanelUsuario.toggleSeguirDesdePerfil('${usuarioId}')">${yaSigo ? '✓ Siguiendo' : '➕ Seguir'}</button>
                   <button class="perfil-btn perfil-btn-secondary" onclick="PanelUsuario.iniciarChatDesdePerfil('${usuarioId}')"><i class="fas fa-comment"></i> Mensaje</button>`;

            var estrellasHtml = '';
            if (promedioEstrellas != null) {
                for (var s = 1; s <= 5; s++) estrellasHtml += '<span style="color:' + (s <= Math.round(promedioEstrellas) ? '#F59E0B' : '#D1D5DB') + ';">★</span>';
            }

            var html = `
                <div class="perfil-container">
                    ${portadaHtml}
                    <div class="perfil-info">
                        <div style="display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;">
                            ${avatarHtml}
                            <div style="flex:1;min-width:200px;">
                                <h2 class="perfil-nombre">${this.escHtml(nombreCompleto)}</h2>
                                <div style="color:var(--texto-secundario);font-size:14px;margin-bottom:2px;">${this.escHtml(nombreUsuarioHandle)}</div>
                                <div class="perfil-datos">
                                    <span>${ubicacion}</span>
                                    ${fechaRegistro ? `<span>🗓️ Miembro desde ${fechaRegistro}</span>` : ''}
                                </div>
                            </div>
                            <div class="perfil-botones">${botonesHtml}</div>
                        </div>
                    </div>
                </div>

                <!-- TARJETA DE CONFIANZA -->
                <div style="background:#fff;border-radius:12px;padding:18px 20px;margin:12px 0;box-shadow:0 2px 8px rgba(0,0,0,0.06);display:flex;flex-wrap:wrap;gap:20px;align-items:center;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        ${promedioEstrellas != null ? `<span style="font-size:16px;">${estrellasHtml}</span><strong>${promedioEstrellas.toFixed(1)}/5</strong><span style="color:var(--texto-terciario);font-size:13px;">(${totalResenas})</span>` : `<span style="color:var(--texto-terciario);font-size:13px;">⭐ Sin calificaciones aún</span>`}
                    </div>
                    <div style="color:var(--texto-secundario);font-size:13px;">📦 ${totalPublicaciones || 0} publicaciones</div>
                    ${usuario.biografia ? `<div style="width:100%;color:var(--texto-secundario);font-size:13px;border-top:1px solid var(--borde-suave);padding-top:10px;margin-top:4px;">${this.escHtml((usuario.biografia || '').substring(0, 200))}</div>` : ''}
                </div>

                <div class="perfil-estadisticas">
                    <div class="perfil-estadistica"><strong>${totalPublicaciones || 0}</strong><span>Publicaciones</span></div>
                    <div class="perfil-estadistica"><strong>${totalSeguidores || 0}</strong><span>Seguidores</span></div>
                    <div class="perfil-estadistica"><strong>${totalSiguiendo || 0}</strong><span>Siguiendo</span></div>
                    <div class="perfil-estadistica"><strong>${totalLikes || 0}</strong><span>Me gusta</span></div>
                </div>

                <div class="perfil-tabs">
                    <button class="perfil-tab active" data-tab="publicaciones" onclick="PanelUsuario.cambiarPestanaPerfil('publicaciones')"><i class="fas fa-newspaper"></i> Publicaciones</button>
                    <button class="perfil-tab" data-tab="acerca" onclick="PanelUsuario.cambiarPestanaPerfil('acerca')"><i class="fas fa-info-circle"></i> Acerca de</button>
                    <button class="perfil-tab" data-tab="resenas" onclick="PanelUsuario.cambiarPestanaPerfil('resenas')"><i class="fas fa-star"></i> Reseñas</button>
                </div>

                <div id="perfilContenido">
                    <div class="feed-loading"><div class="search-loading-spinner"></div><p>Cargando...</p></div>
                </div>
            `;

            container.innerHTML = html;
            this._perfilUsuarioObjActual = usuario;
            this.cambiarPestanaPerfil('publicaciones');

        } catch (e) {
            console.warn('Error cargando perfil:', e);
            container.innerHTML = '<div class="feed-empty"><p>No se pudo cargar el perfil.</p></div>';
        }
    },

    toggleSeguirDesdePerfil: async function(usuarioId) {
        var btn = document.getElementById('perfilBtnSeguir');
        try {
            var { data: existente } = await supabase.from('seguidores').select('id').eq('seguidor_id', usuarioActual.id).eq('seguido_id', usuarioId).maybeSingle();
            if (existente) {
                await supabase.from('seguidores').delete().eq('id', existente.id);
                if (btn) { btn.textContent = '➕ Seguir'; btn.classList.remove('perfil-btn-secondary'); btn.classList.add('perfil-btn-primary'); }
            } else {
                await supabase.from('seguidores').insert({ seguidor_id: usuarioActual.id, seguido_id: usuarioId });
                if (btn) { btn.textContent = '✓ Siguiendo'; btn.classList.remove('perfil-btn-primary'); btn.classList.add('perfil-btn-secondary'); }
            }
        } catch (e) { this.mostrarToast('No se pudo actualizar. Intenta de nuevo.'); }
    },

    // El botón "Mensaje" del perfil usa la MISMA función que "Otras personas" y "Contactar" (iniciarConversacionDirecta, en panel-usuario-3.js):
    // filtra chats directos (producto_id null), pone estado 'activo', revisa bloqueos y, si falla, muestra el motivo real.
    iniciarChatDesdePerfil: async function(usuarioId) {
        if (typeof this.iniciarConversacionDirecta !== 'function') { console.error('remarket-db: falta iniciarConversacionDirecta'); return; }
        await this.iniciarConversacionDirecta(usuarioId);
    },

    cambiarPestanaPerfil: function(tab) {
        document.querySelectorAll('.perfil-tab').forEach(function(el) {
            el.classList.remove('active');
        });
        var tabEl = document.querySelector('.perfil-tab[data-tab="' + tab + '"]');
        if (tabEl) tabEl.classList.add('active');

        var esMiPerfil = this._perfilViendoId === usuarioActual.id;
        var u = this._perfilUsuarioObjActual || usuarioActual;
        var container = document.getElementById('perfilContenido');
        if (tab === 'publicaciones') {
            if (esMiPerfil) {
                container.innerHTML = `
                    <div style="background:#fff;border-radius:12px;padding:32px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                        <div style="font-size:48px;margin-bottom:12px;">📦</div>
                        <p style="color:var(--texto-secundario);margin-bottom:16px;">Administra tus publicaciones (incluye borradores) desde "Mis Publicaciones" en el menú.</p>
                        <button class="btn-publicar" onclick="PanelUsuario.menuClick('publicaciones')">Ir a Mis Publicaciones</button>
                    </div>
                `;
            } else {
                this.cargarPublicacionesDeOtro(this._perfilViendoId);
            }
        } else if (tab === 'acerca') {
            container.innerHTML = `
                <div style="background:#fff;border-radius:12px;padding:24px;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                    <h3 style="margin-bottom:12px;"><i class="fas fa-info-circle"></i> Acerca de</h3>
                    <p style="color:var(--texto-secundario);">${this.escHtml(u.biografia || (esMiPerfil ? 'Aún no escribiste tu biografía. Puedes hacerlo en «Editar perfil».' : 'Este usuario aún no ha escrito una biografía.'))}</p>
                    ${u.ciudad ? `<p style="margin-top:12px;color:var(--texto-secundario);"><i class="fas fa-map-marker-alt"></i> ${this.escHtml(u.ciudad)}${u.pais ? ', ' + this.escHtml(u.pais) : ''}</p>` : ''}
                    ${u.sitio_web ? (this.urlSegura(u.sitio_web) ? `<p style="margin-top:12px;"><i class="fas fa-globe"></i> <a href="${this.escHtml(this.urlSegura(u.sitio_web))}" target="_blank" rel="noopener noreferrer">${this.escHtml(u.sitio_web)}</a></p>` : `<p style="margin-top:12px;"><i class="fas fa-globe"></i> ${this.escHtml(u.sitio_web)}</p>`) : ''}
                    ${u.red_social ? `<p style="margin-top:12px;"><i class="fas fa-share-alt"></i> ${this.escHtml(u.red_social)}</p>` : ''}
                    ${esMiPerfil ? `<p style="margin-top:12px;color:var(--texto-secundario);"><i class="fas fa-envelope"></i> ${this.escHtml(u.correo_electronico || '')}</p>` : ''}
                </div>
            `;
        } else if (tab === 'resenas') {
            this.cargarResenasPerfil(this._perfilViendoId);
        }
    },

    cargarPublicacionesDeOtro: async function(usuarioId) {
        var container = document.getElementById('perfilContenido');
        try {
            var { data: productos } = await supabase.from('productos').select('*').eq('usuario_id', usuarioId).eq('estado', 'aprobado').order('created_at', { ascending: false });
            if (!productos || !productos.length) {
                container.innerHTML = '<div class="feed-empty"><div style="font-size:48px;margin-bottom:12px;">📭</div><p>Este usuario aún no tiene publicaciones.</p></div>';
                return;
            }
            var self = this;
            var html = '';
            for (var i = 0; i < productos.length; i++) {
                var autor = await self.obtenerAutor(productos[i].usuario_id);
                html += self.renderPost(productos[i], autor, false);
            }
            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<div class="feed-empty"><p>Error al cargar publicaciones.</p></div>';
        }
    },

    cargarResenasPerfil: async function(usuarioId) {
        var container = document.getElementById('perfilContenido');
        var self = this;
        try {
            var { data: resenas } = await supabase.from('calificaciones').select('*').eq('usuario_calificado_id', usuarioId).order('created_at', { ascending: false });
            if (!resenas || !resenas.length) {
                container.innerHTML = '<div class="feed-empty"><div style="font-size:48px;margin-bottom:12px;">⭐</div><p>Sin reseñas todavía.</p></div>';
                return;
            }
            var promedio = resenas.reduce(function(s, r) { return s + r.estrellas; }, 0) / resenas.length;
            var html = '<div style="background:#fff;border-radius:12px;padding:16px 20px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,0.06);"><strong style="font-size:18px;">' + promedio.toFixed(1) + '/5</strong> <span style="color:var(--texto-secundario);font-size:13px;">(' + resenas.length + ' reseñas)</span></div>';
            for (var i = 0; i < resenas.length; i++) {
                var r = resenas[i];
                var autor = await self.obtenerAutor(r.usuario_califica_id);
                var nombre = autor ? ((autor.nombres || '') + ' ' + (autor.apellidos || '')).trim() : 'Usuario';
                var estrellasHtml = '';
                for (var s = 1; s <= 5; s++) estrellasHtml += '<span style="color:' + (s <= r.estrellas ? '#F59E0B' : '#D1D5DB') + ';">★</span>';
                html += '<div style="background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:8px;box-shadow:0 1px 4px rgba(0,0,0,0.05);">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:14px;">' + self.escHtml(nombre) + '</strong><span style="font-size:12px;color:var(--texto-terciario);">' + self.tiempoRelativo(r.created_at) + '</span></div>' +
                    '<div style="margin:4px 0;">' + estrellasHtml + '</div>' +
                    (r.comentario ? '<div style="font-size:13px;color:var(--texto-secundario);">' + self.escHtml(r.comentario) + '</div>' : '') +
                    '</div>';
            }
            container.innerHTML = html;
        } catch (e) {
            container.innerHTML = '<div class="feed-empty"><p>Sin reseñas todavía.</p></div>';
        }
    },

    // Devuelve la URL solo si es http:// o https:// válida; si no, ''. Evita enlaces javascript:.
    urlSegura: function(valor) {
        if (!valor) return '';
        var t = String(valor).trim();
        if (!t) return '';
        if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t; // "mitienda.com" -> https://mitienda.com
        try {
            var u = new URL(t);
            if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
            if (!u.hostname || u.hostname.indexOf('.') === -1) return '';
            return u.href;
        } catch (e) { return ''; }
    },

    editarPerfil: async function() {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var self = this;
        var q = function(id) { return document.getElementById(id); };
        var rellenar = function(d) {
            q('editPerfilNombres').value = d.nombres || '';
            q('editPerfilApellidos').value = d.apellidos || '';
            q('editPerfilUsuario').value = d.nombre_usuario || '';
            q('editPerfilBio').value = d.biografia || '';
            q('editPerfilWeb').value = d.sitio_web || '';
            q('editPerfilRed').value = d.red_social || '';
            self.actualizarContadorBio();
        };
        rellenar(usuarioActual);
        q('editPerfilAlert').style.display = 'none';
        q('editPerfilBio').oninput = function() { self.actualizarContadorBio(); };
        q('modalEditarPerfil').style.display = 'flex';
        // Se leen los datos frescos de la base por si la sesión guardada está desactualizada.
        try {
            var { data, error } = await supabase.from('usuarios')
                .select('nombres, apellidos, nombre_usuario, biografia, sitio_web, red_social')
                .eq('id', usuarioActual.id).single();
            if (!error && data && q('modalEditarPerfil').style.display === 'flex') rellenar(data);
        } catch (e) { console.warn('No se pudieron releer los datos del perfil:', e); }
    },

    actualizarContadorBio: function() {
        var area = document.getElementById('editPerfilBio');
        var cont = document.getElementById('editPerfilBioContador');
        if (area && cont) cont.textContent = area.value.length + ' / 300';
    },

    cerrarModalEditarPerfil: function() {
        document.getElementById('modalEditarPerfil').style.display = 'none';
    },

    guardarEditarPerfil: async function() {
        var q = function(id) { return document.getElementById(id); };
        var alertEl = q('editPerfilAlert');
        var btn = q('editPerfilBtnGuardar');
        var error = function(msg) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = msg;
            alertEl.style.display = 'block';
        };
        var limpiar = function(t) { return String(t || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim(); };

        var nombres = limpiar(q('editPerfilNombres').value);
        var apellidos = limpiar(q('editPerfilApellidos').value);
        var usuario = limpiar(q('editPerfilUsuario').value).replace(/^@+/, '').toLowerCase();
        var bio = String(q('editPerfilBio').value || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
        var webCrudo = limpiar(q('editPerfilWeb').value);
        var red = limpiar(q('editPerfilRed').value);

        if (!nombres) return error('Escribe tu nombre.');
        if (!apellidos) return error('Escribe tus apellidos.');
        if (nombres.length > 60 || apellidos.length > 60) return error('Nombres y apellidos: máximo 60 caracteres.');
        if (usuario && !/^[a-z0-9._]{3,30}$/.test(usuario)) return error('El nombre de usuario debe tener de 3 a 30 caracteres: letras, números, punto o guion bajo, sin espacios.');
        if (bio.length > 300) return error('La biografía admite 300 caracteres como máximo.');
        if (red.length > 100) return error('La red social admite 100 caracteres como máximo.');
        var web = '';
        if (webCrudo) {
            web = this.urlSegura(webCrudo);
            if (!web) return error('El sitio web no es válido. Ejemplo: https://mitienda.com');
            if (web.length > 200) return error('El sitio web es demasiado largo.');
        }

        alertEl.style.display = 'none';
        btn.disabled = true;
        try {
            var cambios = {
                nombres: nombres,
                apellidos: apellidos,
                nombre_usuario: usuario || null,
                biografia: bio || null,
                sitio_web: web || null,
                red_social: red || null
            };
            var { error: errBd } = await supabase.from('usuarios').update(cambios).eq('id', usuarioActual.id);
            if (errBd) throw errBd;

            // Se actualiza la sesión local y lo que se ve en pantalla.
            Object.assign(usuarioActual, cambios);
            if (typeof guardarSesionUsuario === 'function') guardarSesionUsuario(usuarioActual);
            window.usuarioActual = usuarioActual;
            var nombreEl = document.querySelector('#accountBtn .user-email');
            if (nombreEl) nombreEl.textContent = nombres;
            var avatarEl = document.querySelector('#accountBtn .user-avatar');
            if (avatarEl) avatarEl.textContent = (nombres.charAt(0) + apellidos.charAt(0)).toUpperCase();

            this.cerrarModalEditarPerfil();
            this.mostrarToast('✅ Perfil actualizado');
            this.cargarPerfilUsuario(usuarioActual.id);
        } catch (e) {
            var msg = (e && e.message) || '';
            if (e && (e.code === '23505' || /nombre_usuario_unico|duplicate key/i.test(msg))) {
                error('Ese nombre de usuario ya está en uso. Prueba con otro.');
            } else if (e && (e.code === '23514' || /biografia_max300/i.test(msg))) {
                error('La biografía admite 300 caracteres como máximo.');
            } else {
                error('No se pudo guardar: ' + (msg || 'intenta de nuevo'));
            }
        } finally {
            btn.disabled = false;
        }
    },

    // Revisa que el archivo sea una imagen real y que no pese de más, antes de
    // gastar tiempo subiéndolo. tamanoMaxMB por defecto 5 MB.
    // Extensión real según el tipo de imagen (antes siempre se guardaba como .jpg).
    _extensionImagen: function(file) {
        var mapa = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
        return mapa[file.type] || 'jpg';
    },

    _validarImagen: function(file, tamanoMaxMB) {
        var tiposValidos = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (tiposValidos.indexOf(file.type) === -1) {
            return 'Ese archivo no es una imagen válida (solo JPG, PNG, WEBP o GIF).';
        }
        var limite = (tamanoMaxMB || 5) * 1024 * 1024;
        if (file.size > limite) {
            return 'La imagen pesa demasiado (máximo ' + (tamanoMaxMB || 5) + ' MB).';
        }
        return null; // sin error
    },

    // === FOTO DE PERFIL Y PORTADA (21/12/2026): el mismo trato que las fotos del chat ===
    // Antes: tipo según el nombre del archivo, sin reducir (conservaba el GPS), sin filtro de contenido y la foto vieja quedaba pública.
    // Ahora: tipo según el CONTENIDO, se reduce (borra el GPS), pasa por fotoEsSegura (si no se puede verificar, NO se sube) y se borra la foto anterior.
    FOTO_USUARIO_MAX_ORIGINAL_BYTES: 10 * 1024 * 1024, // lo que se acepta ANTES de reducir
    FOTO_PERFIL_LADO: 512,                              // lado más largo de la foto de perfil (se ve en círculo, chica)
    FOTO_PORTADA_LADO: 1600,                            // lado más largo de la portada

    // Redibuja la imagen en un canvas con el lado más largo <= ladoMax y la devuelve como JPEG (sin metadatos: no queda el GPS).
    // (Igual que _reducirFotoChat, pero con el tamaño como parámetro.)
    _reducirFotoPerfil: async function(file, ladoMax) {
        var url = URL.createObjectURL(file);
        try {
            var img = new Image();
            await new Promise(function(resolve, reject) { img.onload = resolve; img.onerror = function() { reject(new Error('no se pudo leer la imagen')); }; img.src = url; });
            var escala = Math.min(1, ladoMax / Math.max(img.naturalWidth, img.naturalHeight));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
            var c2d = canvas.getContext('2d');
            c2d.fillStyle = '#ffffff'; // PNG/WebP con transparencia: fondo blanco en vez de negro
            c2d.fillRect(0, 0, canvas.width, canvas.height);
            c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
            var blob = await new Promise(function(resolve) { canvas.toBlob(resolve, 'image/jpeg', 0.85); });
            if (!blob) throw new Error('no se pudo reducir la imagen');
            return blob;
        } finally {
            URL.revokeObjectURL(url);
        }
    },

    // Valida, reduce y revisa la foto. Devuelve { blob } si todo bien, o { aviso, etapa, error } si no se debe subir.
    _prepararFotoUsuario: async function(file, ladoMax) {
        if (file.size > this.FOTO_USUARIO_MAX_ORIGINAL_BYTES) return { etapa: 'validar', aviso: 'La imagen pesa demasiado (máximo ' + (this.FOTO_USUARIO_MAX_ORIGINAL_BYTES / 1048576) + ' MB).' };
        var tipoReal = await this._tipoRealImagen(file); // mira los primeros bytes: no se confía en el nombre ni en file.type
        if (!tipoReal) return { etapa: 'validar', aviso: 'Ese archivo no es una imagen válida (solo JPG, PNG o WEBP).' };
        var blob;
        try { blob = await this._reducirFotoPerfil(file, ladoMax); }
        catch (e) { return { etapa: 'reducir', error: e, aviso: 'No se pudo leer la imagen. Prueba con otra.' }; }
        var veredicto = await this.fotoEsSegura(blob); // se revisa la foto YA reducida: la que de verdad se sube
        if (veredicto === 'rechazada') return { etapa: 'revisar', aviso: '🚫 Esa foto no está permitida en remarket-db.' };
        if (veredicto !== 'segura') return { etapa: 'revisar', error: new Error(this._ultimoErrorFiltro || 'filtro no disponible'), aviso: 'No se pudo verificar la foto ahora. Intenta de nuevo en un momento.' };
        return { blob: blob };
    },

    // De una URL pública de Supabase saca la ruta dentro del bucket, SOLO si está en la carpeta propia (nunca se borra nada ajeno).
    _rutaPropiaEnBucket: function(url, bucket, prefijo) {
        var marca = '/object/public/' + bucket + '/';
        var texto = String(url || '');
        var i = texto.indexOf(marca);
        if (i === -1) return null;
        var ruta;
        try { ruta = decodeURIComponent(texto.slice(i + marca.length).split('?')[0]); } catch (e) { return null; }
        if (ruta.indexOf('..') !== -1 || ruta.indexOf(prefijo) !== 0) return null;
        return ruta;
    },

    _borrarFotoStorage: async function(bucket, ruta) {
        try {
            var { error } = await supabase.storage.from(bucket).remove([ruta]);
            if (error) console.warn('remarket-db: no se pudo borrar la foto', bucket, ruta, error);
        } catch (e) {
            console.warn('remarket-db: no se pudo borrar la foto', bucket, ruta, e);
        }
    },

    // Camino común de foto de perfil y portada. o = { file, ladoMax, bucket, carpeta, prefijoNombre, columna, inputId, textoOk }
    _subirFotoUsuario: async function(o) {
        if (!o.file) return;
        if (this._subiendoFotoUsuario) { this.mostrarToast('Espera a que termine la foto anterior.'); return; }
        this._subiendoFotoUsuario = true;
        var etapa = 'validar', rutaNueva = null, guardada = false;
        try {
            this.mostrarToast('🔎 Revisando la foto… (la primera vez puede tardar unos segundos)');
            var prep = await this._prepararFotoUsuario(o.file, o.ladoMax);
            if (!prep.blob) {
                if (prep.error) console.error('remarket-db: foto de usuario, etapa ' + prep.etapa + ':', prep.error);
                this.mostrarToast(prep.aviso);
                return;
            }
            etapa = 'subir';
            rutaNueva = o.carpeta + '/' + usuarioActual.id + '/' + o.prefijoNombre + Date.now() + '.jpg';
            var { error: errSubida } = await supabase.storage.from(o.bucket).upload(rutaNueva, prep.blob, { contentType: 'image/jpeg' });
            if (errSubida) throw errSubida;
            var { data: urlData } = supabase.storage.from(o.bucket).getPublicUrl(rutaNueva);
            etapa = 'guardar';
            var cambios = {}; cambios[o.columna] = urlData.publicUrl;
            var { error: errGuardar } = await supabase.from('usuarios').update(cambios).eq('id', usuarioActual.id);
            if (errGuardar) throw errGuardar;
            guardada = true;

            // Foto nueva puesta: se actualiza lo que se ve y se retira la anterior (puede traer GPS o algo que ya no se quiere público).
            var urlVieja = usuarioActual[o.columna];
            usuarioActual[o.columna] = urlData.publicUrl;
            window.usuarioActual = usuarioActual;
            if (typeof guardarSesionUsuario === 'function') { try { guardarSesionUsuario(usuarioActual); } catch (e) {} }
            if (o.columna === 'foto_perfil') { var imgCab = document.querySelector('#accountBtn img'); if (imgCab) imgCab.src = urlData.publicUrl; }
            try { this.limpiarCacheFeed(); } catch (e) {} // el muro guardado en el navegador aún trae la foto vieja
            var rutaVieja = this._rutaPropiaEnBucket(urlVieja, o.bucket, o.carpeta + '/' + usuarioActual.id + '/');
            if (rutaVieja && rutaVieja !== rutaNueva) await this._borrarFotoStorage(o.bucket, rutaVieja);

            this.mostrarToast(o.textoOk);
            this.cargarMiPerfilFB();
        } catch (e) {
            console.error('remarket-db: no se pudo subir la foto de usuario (etapa ' + etapa + '):', e);
            // Si se subió pero no se pudo guardar en el perfil, no se deja un archivo suelto
            if (rutaNueva && !guardada && etapa === 'guardar') await this._borrarFotoStorage(o.bucket, rutaNueva);
            this.mostrarToast('No se pudo subir la foto. Intenta de nuevo.');
        } finally {
            this._subiendoFotoUsuario = false;
            var inp = document.getElementById(o.inputId);
            if (inp) inp.value = ''; // para poder elegir la misma foto otra vez
        }
    },

    subirFotoPerfil: async function(file) {
        await this._subirFotoUsuario({ file: file, ladoMax: this.FOTO_PERFIL_LADO, bucket: 'avatars', carpeta: 'perfiles', prefijoNombre: 'foto_perfil_', columna: 'foto_perfil', inputId: 'inputFotoPerfil', textoOk: '✅ Foto de perfil actualizada' });
    },

    subirPortada: async function(file) {
        await this._subirFotoUsuario({ file: file, ladoMax: this.FOTO_PORTADA_LADO, bucket: 'portadas', carpeta: 'portadas', prefijoNombre: 'portada_', columna: 'foto_portada', inputId: 'inputPortada', textoOk: '✅ Portada actualizada' });
    },

    // === COMPARTIR ESTILO FACEBOOK === [FASE 4 - Compartir Publicaciones]
    abrirModalCompartirFB: function(productoId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        this._productoCompartiendo = productoId;

        document.getElementById('compartirTexto').value = '';
        document.getElementById('compartirBuscarPersona').value = '';
        document.getElementById('compartirResultadosPersona').innerHTML = '';
        document.getElementById('compartirSugerenciasIA').innerHTML = '';
        document.getElementById('compartirAlert').style.display = 'none';
        document.getElementById('compartirFiltroRubro').value = '';
        document.querySelectorAll('.compartir-filtro-zona').forEach(function(b) { b.classList.remove('activo'); });
        this._destinatariosSeleccionados = [];
        this.renderChipsSeleccionados();

        // El acordeón siempre nace con "Enviar por mensaje" abierto, y las demás cerradas
        document.querySelectorAll('.compartir-opcion').forEach(function(el) { el.classList.remove('abierta'); });
        document.getElementById('compartirOpcionMensaje').classList.add('abierta');

        this.cargarVistaPreviaCompartir(productoId);
        document.getElementById('modalCompartirFB').style.display = 'flex';
    },

    toggleOpcionCompartir: function(nombre) {
        var idContenido = nombre === 'mensaje' ? 'compartirContenidoMensaje' : 'compartirContenidoRepostear';
        var opcion = document.getElementById(idContenido).closest('.compartir-opcion');
        var yaAbierta = opcion.classList.contains('abierta');

        // Acordeón: solo una sección expandida a la vez, como en Facebook
        document.querySelectorAll('.compartir-opcion').forEach(function(el) { el.classList.remove('abierta'); });
        if (!yaAbierta) opcion.classList.add('abierta');
    },

    cerrarModalCompartir: function() {
        document.getElementById('modalCompartirFB').style.display = 'none';
    },

    cargarVistaPreviaCompartir: async function(productoId) {
        try {
            var { data: producto, error } = await supabase
                .from('productos')
                .select('*')
                .eq('id', productoId)
                .maybeSingle();
                
            if (error || !producto) return;
            
            // El autor se lee de la vista pública (obtenerAutor): como `usuarios` ahora solo deja ver la fila propia,
            // el join directo devolvería vacío para productos de otras personas.
            var autor = (await this.obtenerAutor(producto.usuario_id)) || {};
            var nombreAutor = ((autor.nombres || '') + ' ' + (autor.apellidos || '')).trim() || 'Usuario';
            var titulo = producto.titulo || 'Sin título';
            var desc = producto.descripcion || '';
            var fecha = this.tiempoRelativo(producto.created_at);
            var imagen = (producto.fotos && producto.fotos.length) ? producto.fotos[0] : null;
            
            document.getElementById('compartirPreviewNombre').textContent = nombreAutor;
            document.getElementById('compartirPreviewAvatar').textContent = nombreAutor.charAt(0).toUpperCase();
            document.getElementById('compartirPreviewFecha').textContent = fecha;
            document.getElementById('compartirPreviewTitulo').textContent = titulo;
            document.getElementById('compartirPreviewDesc').textContent = desc.substring(0, 120);
            
            var imgContainer = document.getElementById('compartirPreviewImagen');
            if (imagen) {
                // Se escapan título e imagen antes de insertarlos: si un producto tuviera
                // un título malicioso tipo "><img onerror=...>", no debe poder ejecutarse.
                imgContainer.innerHTML = `<img src="${this.escHtml(imagen)}" alt="${this.escHtml(titulo)}">`;
            } else {
                imgContainer.innerHTML = '📷';
            }

            this._categoriaProductoCompartiendo = producto.categoria || null;
            this.sugerirPersonasInteresadas(producto.categoria);
        } catch (e) {
            console.warn('Error cargando vista previa:', e);
        }
    },

    // Contactos recientes del chat: prioridad #1 en las sugerencias de Compartir, igual que Facebook
    obtenerContactosRecientes: async function(limite) {
        try {
            var bloqueados = await this.obtenerBloqueados();
            var { data: convs, error } = await supabase.from('conversaciones').select('comprador_id, vendedor_id, updated_at')
                .or('comprador_id.eq.' + usuarioActual.id + ',vendedor_id.eq.' + usuarioActual.id)
                .order('updated_at', { ascending: false }).limit(15);
            if (error) throw error;
            var vistos = {};
            var contactos = [];
            for (var i = 0; i < (convs || []).length && contactos.length < (limite || 5); i++) {
                var otroId = convs[i].comprador_id === usuarioActual.id ? convs[i].vendedor_id : convs[i].comprador_id;
                if (vistos[otroId] || bloqueados.indexOf(otroId) !== -1) continue;
                vistos[otroId] = true;
                var otro = await this.obtenerAutor(otroId);
                if (otro) contactos.push({ id: otroId, nombres: otro.nombres, apellidos: otro.apellidos, foto_perfil: otro.foto_perfil });
            }
            return contactos;
        } catch (e) {
            console.warn('Error obteniendo contactos recientes:', e);
            return [];
        }
    },

    // Sugerencia de IA: busca usuarios cuyos intereses coinciden con la categoría del producto
    sugerirPersonasInteresadas: async function(categoria) {
        var cont = document.getElementById('compartirSugerenciasIA');
        if (!cont) return;
        cont.innerHTML = '<div class="user-picker-empty">🤖 Buscando sugerencias...</div>';
        var self = this;
        function pintarCirculos(titulo, candidatos) {
            if (!candidatos.length) return false;
            cont.innerHTML = '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:4px;">' + titulo + '</div>' +
                '<div class="compartir-contactos-row">' + candidatos.map(function(u) {
                    var nombre = ((u.nombres || '') + ' ' + (u.apellidos || '')).trim() || 'Usuario';
                    var inicial = nombre.charAt(0).toUpperCase() || 'U';
                    var fotoHtml = PanelUsuario.avatarHtml(u.foto_perfil, nombre, { tam: 32 });
                    return '<div class="compartir-contacto-circulo" id="pickerItem-' + u.id + '" data-pu-accion="picker" data-id="' + self.escHtml(u.id) + '" data-nombre="' + self.escHtml(nombre) + '" data-contexto="compartir">' +
                        '<div class="compartir-contacto-avatar-wrap"><div class="compartir-contacto-avatar">' + fotoHtml + '</div><span class="compartir-contacto-check">✓</span></div>' +
                        '<div class="compartir-contacto-nombre">' + self.escHtml(nombre.split(' ')[0]) + '</div></div>';
                }).join('') + '</div>';
            return true;
        }
        function pintarLista(titulo, candidatos, etiquetaFn) {
            if (!candidatos.length) return false;
            cont.innerHTML = '<div style="font-size:12px;color:var(--texto-secundario);margin-bottom:6px;">' + titulo + '</div>' +
                candidatos.map(function(u) {
                    var nombre = ((u.nombres || '') + ' ' + (u.apellidos || '')).trim() || 'Usuario';
                    var inicial = nombre.charAt(0).toUpperCase() || 'U';
                    var fotoHtml = PanelUsuario.avatarHtml(u.foto_perfil, nombre, { tam: 44, clase: 'user-picker-avatar', claseFallback: 'user-picker-avatar' });
                    return '<div class="user-picker-item" id="pickerItem-' + u.id + '" data-pu-accion="picker" data-id="' + self.escHtml(u.id) + '" data-nombre="' + self.escHtml(nombre) + '" data-contexto="compartir">' +
                        '<div class="user-picker-avatar-wrap">' + fotoHtml + '<span class="check-seleccionado">✓</span></div>' +
                        '<div style="flex:1;"><div class="user-picker-name">' + self.escHtml(nombre) + '</div>' +
                        '<div class="user-picker-email">' + etiquetaFn(u) + '</div></div></div>';
                }).join('');
            return true;
        }
        try {
            // Prioridad 1: gente con la que ya chateaste antes, como círculos, igual que en Facebook
            var recientes = await this.obtenerContactosRecientes(6);
            if (pintarCirculos('🕑 Contactos recientes', recientes)) return;

            // Prioridad 2: si no hay contactos, gente interesada en la categoría del producto
            if (categoria) {
                var bloqueados = await this.obtenerBloqueados();
                var { data, error } = await supabase
                    .from('perfiles_publicos')
                    .select('id, nombres, apellidos, categoria, foto_perfil')
                    .ilike('categoria', '%' + categoria + '%')
                    .neq('id', usuarioActual.id)
                    .limit(5);
                if (error) throw error;
                var candidatos = (data || []).filter(function(u) { return bloqueados.indexOf(u.id) === -1; });
                if (pintarLista('✨ Personas interesadas en <strong>' + this.escHtml(categoria) + '</strong>:', candidatos, function(u) { return '✨ Interesado en ' + self.escHtml(u.categoria || categoria); })) return;
            }
            cont.innerHTML = '<div class="user-picker-empty">💡 Busca por nombre, categoría o zona arriba (ej: "gente de tecnología cerca de mí").</div>';
        } catch (e) {
            cont.innerHTML = '';
            console.warn('No se pudo cargar sugerencias:', e);
        }
    },

    // === CONFIGURACIÓN (intereses y localidad) ===
    // === REPORTAR PUBLICACIÓN ===
    _productoReportando: null,

    OPCIONES_REPORTE_PUBLICACION: ['Estafa o fraude', 'Contenido ofensivo', 'Precio falso o engañoso', 'Producto o servicio prohibido', 'Otro'],
    OPCIONES_REPORTE_USUARIO: ['Acoso o comportamiento abusivo', 'Estafa o fraude', 'Suplantación de identidad', 'Spam', 'Otro'],
    _renderOpcionesReportar: function(opciones) {
        document.getElementById('reportarOpciones').innerHTML = opciones.map(function(op, i) {
            return '<label style="display:flex;align-items:center;gap:8px;font-size:14px;"><input type="radio" name="reportarMotivo" value="' + op + '"' + (i === 0 ? ' checked' : '') + '> ' + op + '</label>';
        }).join('');
    },
    abrirModalReportar: function(productoId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        this._productoReportando = productoId;
        this._usuarioReportando = null;
        this._mensajeReportando = null;
        this._comentarioReportando = null;
        document.getElementById('reportarTitulo').textContent = 'Reportar publicación';
        document.getElementById('reportarPregunta').textContent = '¿Por qué quieres reportar esta publicación?';
        this._renderOpcionesReportar(this.OPCIONES_REPORTE_PUBLICACION);
        document.getElementById('reportarDetalle').value = '';
        document.getElementById('reportarAlert').style.display = 'none';
        document.getElementById('modalReportar').style.display = 'flex';
    },
    abrirModalReportarUsuario: function(usuarioId, nombre) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        this._productoReportando = null;
        this._usuarioReportando = usuarioId;
        this._mensajeReportando = null;
        this._comentarioReportando = null;
        document.getElementById('reportarTitulo').textContent = 'Reportar a ' + nombre;
        document.getElementById('reportarPregunta').textContent = '¿Por qué quieres reportar a este usuario?';
        this._renderOpcionesReportar(this.OPCIONES_REPORTE_USUARIO);
        document.getElementById('reportarDetalle').value = '';
        document.getElementById('reportarAlert').style.display = 'none';
        document.getElementById('modalReportar').style.display = 'flex';
    },

    // Reporte de un mensaje concreto del chat. vistaPrevia es solo para que la persona vea cuál reporta (entra con textContent).
    abrirModalReportarMensaje: function(mensajeId, usuarioId, vistaPrevia) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        this._productoReportando = null;
        this._usuarioReportando = usuarioId;
        this._mensajeReportando = mensajeId;
        this._comentarioReportando = null;
        var vista = String(vistaPrevia || '').trim();
        if (vista.length > 80) vista = vista.slice(0, 80) + '…';
        document.getElementById('reportarTitulo').textContent = 'Reportar mensaje';
        document.getElementById('reportarPregunta').textContent = '¿Por qué quieres reportar este mensaje?' + (vista ? ' «' + vista + '»' : '');
        this._renderOpcionesReportar(this.OPCIONES_REPORTE_USUARIO);
        document.getElementById('reportarDetalle').value = '';
        document.getElementById('reportarAlert').style.display = 'none';
        document.getElementById('modalReportar').style.display = 'flex';
    },

    // Reporte de un comentario de una publicación. Supabase completa quién lo escribió y guarda la copia del texto
    // (sql/comentarios-moderacion.sql), igual que con los mensajes del chat.
    reportarComentario: function(comentarioId, autorId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        if (autorId === usuarioActual.id) return;
        this._productoReportando = null;
        this._usuarioReportando = autorId || null;
        this._mensajeReportando = null;
        this._comentarioReportando = comentarioId;
        var el = document.getElementById('comment-' + comentarioId);
        var tx = el && el.querySelector('.comment-text');
        var vista = String((tx && tx.textContent) || '').trim();
        if (vista.length > 80) vista = vista.slice(0, 80) + '…';
        document.getElementById('reportarTitulo').textContent = 'Reportar comentario';
        document.getElementById('reportarPregunta').textContent = '¿Por qué quieres reportar este comentario?' + (vista ? ' «' + vista + '»' : '');
        this._renderOpcionesReportar(this.OPCIONES_REPORTE_USUARIO);
        document.getElementById('reportarDetalle').value = '';
        document.getElementById('reportarAlert').style.display = 'none';
        document.getElementById('modalReportar').style.display = 'flex';
    },

    cerrarModalReportar: function() {
        document.getElementById('modalReportar').style.display = 'none';
    },

    enviarReporte: async function() {
        var alertEl = document.getElementById('reportarAlert');
        var motivoRadio = document.querySelector('input[name="reportarMotivo"]:checked');
        var motivo = motivoRadio ? motivoRadio.value : 'Otro';
        var detalle = document.getElementById('reportarDetalle').value.trim();
        try {
            var datos = {
                producto_id: this._productoReportando || null,
                usuario_reportado_id: this._usuarioReportando || null,
                usuario_reporta_id: usuarioActual.id,
                motivo: motivo,
                detalle: detalle || null,
                estado: 'pendiente'
            };
            // Solo si se reporta un mensaje: Supabase completa la copia del texto y quién lo escribió (no se confía en lo que mande la página)
            if (this._mensajeReportando) datos.mensaje_id = this._mensajeReportando;
            // Igual para un comentario: solo se manda el id; autor y copia del texto los pone Supabase
            if (this._comentarioReportando) datos.comentario_id = this._comentarioReportando;
            var { error } = await supabase.from('reportes').insert(datos);
            if (error) throw error;
            this.cerrarModalReportar();
            this.mostrarToast(this._comentarioReportando ? '✅ Gracias por avisarnos. Vamos a revisar este comentario.' : this._mensajeReportando ? '✅ Gracias por avisarnos. Vamos a revisar este mensaje.' : (this._usuarioReportando ? '✅ Gracias por avisarnos. Vamos a revisar a este usuario.' : '✅ Gracias por avisarnos. Vamos a revisar esta publicación.'));
            this._mensajeReportando = null;
            this._comentarioReportando = null;
        } catch (e) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = (e && e.code === '23505') ? (this._comentarioReportando ? 'Ya reportaste este comentario. Lo estamos revisando.' : 'Ya reportaste este mensaje. Lo estamos revisando.') : 'No se pudo enviar el reporte: ' + ((e && e.message) || 'intenta de nuevo');
            alertEl.style.display = 'block';
        }
    },

    abrirModalConfiguracion: function(modo) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var actuales = usuarioActual.categoria ? usuarioActual.categoria.split(',').map(function(c) { return c.trim(); }) : [];
        document.querySelectorAll('#configInteresesGrid input[type=checkbox]').forEach(function(chk) {
            chk.checked = actuales.indexOf(chk.value) !== -1;
        });
        document.getElementById('configCiudad').value = usuarioActual.ciudad || (typeof UbicacionUsuario !== 'undefined' ? UbicacionUsuario.ciudad.replace('🌍 ', '') : '') || '';
        document.getElementById('configPais').value = usuarioActual.pais || (typeof UbicacionUsuario !== 'undefined' ? UbicacionUsuario.pais : '') || '';
        document.getElementById('configNotifMensajes').checked = usuarioActual.notif_mensajes !== false;
        document.getElementById('configNotifComentarios').checked = usuarioActual.notif_comentarios !== false;
        document.getElementById('configNotifLikes').checked = usuarioActual.notif_likes !== false;
        var privacidadActual = usuarioActual.privacidad_mensajes || 'todos';
        var radioPriv = document.querySelector('input[name="configPrivacidad"][value="' + privacidadActual + '"]');
        if (radioPriv) radioPriv.checked = true;
        document.getElementById('configNuevaPassword').value = '';
        document.getElementById('configNuevoCorreo').value = '';
        // Muestra con qué correo se está entrando (si el perfil no lo trae, se lee de la sesión).
        var elCorreoActual = document.getElementById('configCorreoActual');
        if (elCorreoActual) {
            elCorreoActual.textContent = usuarioActual.correo_electronico || '';
            if (!usuarioActual.correo_electronico) {
                supabase.auth.getUser().then(function(r) {
                    var em = r && r.data && r.data.user && r.data.user.email;
                    if (em) elCorreoActual.textContent = em;
                });
            }
        }
        document.getElementById('configAlert').style.display = 'none';
        document.getElementById('configPasswordAlert').style.display = 'none';
        document.getElementById('configCorreoAlert').style.display = 'none';
        // modo 'clave': la persona entró con el enlace de "Olvidé mi contraseña"; se la lleva a crear la nueva.
        var avisoClave = document.getElementById('configAvisoClave');
        if (avisoClave) avisoClave.style.display = (modo === 'clave') ? 'block' : 'none';
        document.getElementById('modalConfiguracion').style.display = 'flex';
        if (modo === 'clave') {
            setTimeout(function() {
                var campo = document.getElementById('configNuevaPassword');
                if (campo) { campo.scrollIntoView({ behavior: 'smooth', block: 'center' }); campo.focus(); }
            }, 200);
        }
    },

    cerrarModalConfiguracion: function() {
        document.getElementById('modalConfiguracion').style.display = 'none';
    },

    guardarConfiguracion: async function() {
        var alertEl = document.getElementById('configAlert');
        var seleccionados = Array.from(document.querySelectorAll('#configInteresesGrid input[type=checkbox]:checked')).map(function(chk) { return chk.value; });
        var categoria = seleccionados.length ? seleccionados.join(', ') : 'General';
        var ciudad = document.getElementById('configCiudad').value.trim();
        var pais = normalizarPaisEs(document.getElementById('configPais').value.trim());
        var notifMensajes = document.getElementById('configNotifMensajes').checked;
        var notifComentarios = document.getElementById('configNotifComentarios').checked;
        var notifLikes = document.getElementById('configNotifLikes').checked;
        var privacidadRadio = document.querySelector('input[name="configPrivacidad"]:checked');
        var privacidad = privacidadRadio ? privacidadRadio.value : 'todos';
        try {
            var { error } = await supabase.from('usuarios').update({
                categoria: categoria,
                ciudad: ciudad || null,
                pais: pais || null,
                notif_mensajes: notifMensajes,
                notif_comentarios: notifComentarios,
                notif_likes: notifLikes,
                privacidad_mensajes: privacidad
            }).eq('id', usuarioActual.id);
            if (error) throw error;
            usuarioActual.categoria = categoria;
            usuarioActual.ciudad = ciudad || null;
            usuarioActual.pais = pais || null;
            usuarioActual.notif_mensajes = notifMensajes;
            usuarioActual.notif_comentarios = notifComentarios;
            usuarioActual.notif_likes = notifLikes;
            usuarioActual.privacidad_mensajes = privacidad;
            window.usuarioActual = usuarioActual;
            if (ciudad && typeof UbicacionUsuario !== 'undefined') {
                UbicacionUsuario.ciudad = ciudad;
                UbicacionUsuario.pais = pais || UbicacionUsuario.pais;
                UbicacionUsuario.actualizarUI();
            }
            this.actualizarTarjetasUsuario();
            this.mostrarToast('✅ Configuración guardada');
            this.cerrarModalConfiguracion();
        } catch (e) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = 'Error al guardar: ' + (e.message || 'intenta de nuevo');
            alertEl.style.display = 'block';
        }
    },

    cambiarPasswordCuenta: async function() {
        var alertEl = document.getElementById('configPasswordAlert');
        var nueva = document.getElementById('configNuevaPassword').value;
        if (!nueva || nueva.length < 8) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = 'La contraseña debe tener al menos 8 caracteres';
            alertEl.style.display = 'block';
            return;
        }
        try {
            var { error } = await supabase.auth.updateUser({ password: nueva });
            if (error) throw error;
            var avisoOk = document.getElementById('configAvisoClave');
            if (avisoOk) avisoOk.style.display = 'none';
            document.getElementById('configNuevaPassword').value = '';
            alertEl.className = 'alert alert-success';
            alertEl.textContent = '✅ Contraseña actualizada';
            alertEl.style.display = 'block';
        } catch (e) {
            alertEl.className = 'alert alert-error';
            var msgPw = (e && e.message) || '';
            if (/different from the old/i.test(msgPw)) msgPw = 'Esa ya es tu contraseña actual. Escribe una diferente.';
            else if (/session missing/i.test(msgPw)) msgPw = 'Tu sesión venció. Cierra sesión, vuelve a entrar e inténtalo de nuevo.';
            else if (/at least|weak|short/i.test(msgPw)) msgPw = 'La contraseña es muy débil o corta. Usa más caracteres, con letras y números.';
            alertEl.textContent = 'No se pudo cambiar: ' + (msgPw || 'intenta de nuevo');
            alertEl.style.display = 'block';
        }
    },

    cambiarCorreoCuenta: async function() {
        var alertEl = document.getElementById('configCorreoAlert');
        var nuevo = document.getElementById('configNuevoCorreo').value.trim();
        if (!nuevo || nuevo.indexOf('@') === -1) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = 'Ingresa un correo válido';
            alertEl.style.display = 'block';
            return;
        }
        try {
            var { error } = await supabase.auth.updateUser({ email: nuevo });
            if (error) throw error;
            alertEl.className = 'alert alert-success';
            alertEl.textContent = '✅ Revisa tu correo actual y el nuevo para confirmar el cambio';
            alertEl.style.display = 'block';
        } catch (e) {
            alertEl.className = 'alert alert-error';
            alertEl.textContent = 'No se pudo cambiar: ' + (e.message || 'intenta de nuevo');
            alertEl.style.display = 'block';
        }
    },

    confirmarCompartirFB: async function() {
        var productoId = this._productoCompartiendo;
        var texto = document.getElementById('compartirTexto').value.trim();
        
        try {
            var { data: existente } = await supabase
                .from('reposts')
                .select('id')
                .eq('usuario_id', usuarioActual.id)
                .eq('producto_id', productoId)
                .maybeSingle();
                
            if (existente) {
                await supabase
                    .from('reposts')
                    .update({ comentario: texto || null })
                    .eq('id', existente.id);
            } else {
                await supabase
                    .from('reposts')
                    .insert({ 
                        usuario_id: usuarioActual.id, 
                        producto_id: productoId, 
                        comentario: texto || null 
                    });
            }
            
            this.mostrarToast('✅ Publicación compartida en tu perfil');
            this.cerrarModalCompartir();
            this.cargarFeed();
        } catch (e) {
            this.mostrarToast('Error al compartir: ' + (e.message || 'intenta de nuevo'));
        }
    },

    // === COMENTARIOS ESTILO FACEBOOK === [FASE 4 - Comentarios]
    toggleComentarios: async function(productoId) {
        var box = document.getElementById('commentsBox-' + productoId);
        if (!box) return;
        var abrir = box.style.display === 'none';
        box.style.display = abrir ? 'block' : 'none';
        if (abrir) await this.cargarComentariosFB(productoId);
    },

    cargarComentariosFB: async function(productoId) {
        var lista = document.getElementById('commentsList-' + productoId);
        if (!lista) return;
        lista.innerHTML = '<span style="color:var(--texto-terciario);">Cargando comentarios...</span>';
        try {
            var { data: comentarios, error } = await supabase
                .from('comentarios')
                .select('*')
                .eq('producto_id', productoId)
                .order('created_at', { ascending: false })
                .limit(50);
            if (error) throw error;
            if (!comentarios || !comentarios.length) { 
                lista.innerHTML = '<span style="color:var(--texto-terciario);">Sé el primero en comentar.</span>'; 
                return; 
            }
            
            var autoresCache = {};
            var html = '';
            for (var i = 0; i < comentarios.length; i++) {
                var c = comentarios[i];
                var nombre = 'Usuario';
                var foto = '';
                if (c.usuario_id) {
                    if (autoresCache[c.usuario_id]) {
                        nombre = autoresCache[c.usuario_id].nombre;
                        foto = autoresCache[c.usuario_id].foto;
                    } else {
                        var { data: u } = await supabase
                            .from('perfiles_publicos')
                            .select('nombres, apellidos, foto_perfil')
                            .eq('id', c.usuario_id)
                            .maybeSingle();
                        if (u) { 
                            nombre = ((u.nombres || '') + ' ' + (u.apellidos || '')).trim() || 'Usuario';
                            foto = u.foto_perfil || '';
                            autoresCache[c.usuario_id] = { nombre: nombre, foto: foto };
                        }
                    }
                }
                var inicial = nombre.charAt(0).toUpperCase();
                var fotoHtml = foto ? `<img src="${this.escHtml(foto)}" alt="${this.escHtml(nombre)}">` : inicial;
                var esMio = usuarioActual && c.usuario_id === usuarioActual.id;
                
                html += `
                    <div class="comment-item" id="comment-${c.id}">
                        <div class="comment-avatar">${fotoHtml}</div>
                        <div class="comment-body">
                            <div class="comment-header">
                                <span class="comment-name">${this.escHtml(nombre)}</span>
                                <span class="comment-time">${this.tiempoRelativo(c.created_at)}</span>
                            </div>
                            <div class="comment-text">${this.escHtml(c.texto)}</div>
                            <div class="comment-actions">
                                <button id="commentLikeBtn-${c.id}" onclick="PanelUsuario.likeComentario('${c.id}')"><i class="far fa-thumbs-up"></i> Me gusta <span id="commentLikesCount-${c.id}">${c.likes_count || 0}</span></button>
                                ${esMio ? `<button class="delete-btn" onclick="PanelUsuario.eliminarComentario('${c.id}')"><i class="fas fa-trash"></i> Eliminar</button>` : `<button class="report-btn" title="Reportar comentario" onclick="PanelUsuario.reportarComentario('${c.id}', '${c.usuario_id}')"><i class="fas fa-flag"></i> Reportar</button>`}
                            </div>
                        </div>
                    </div>
                `;
            }
            lista.innerHTML = html;
        } catch (e) {
            lista.innerHTML = '<span style="color:var(--texto-terciario);">No se pudieron cargar los comentarios.</span>';
        }
    },

    COMENTARIO_MAX_LARGO: 1000, // mismo número que el disparador de Supabase
    enviarComentarioFB: async function(productoId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var input = document.getElementById('commentInput-' + productoId);
        var texto = input ? input.value.trim() : '';
        if (!texto) return;
        // Misma revisión de palabras que el chat (contacto/pagos fuera de la plataforma, teléfonos) + contenido prohibido.
        // Esto solo da un aviso rápido: la barrera real es el disparador de Supabase (sql/comentarios-moderacion.sql).
        if (texto.length > this.COMENTARIO_MAX_LARGO) { this.mostrarToast('🚫 El comentario es muy largo (máximo ' + this.COMENTARIO_MAX_LARGO + ' caracteres).'); return; }
        var mod = this.moderarMensaje(texto);
        if (!mod.permitido) { this.mostrarToast(mod.motivo); return; }
        if (this.contieneContenidoProhibido(texto)) { this.mostrarToast('🚫 Este comentario contiene algo que no está permitido en remarket-db.'); return; }
        
        try {
            var { data: comentario, error } = await supabase
                .from('comentarios')
                .insert({ 
                    usuario_id: usuarioActual.id, 
                    producto_id: productoId, 
                    texto: texto 
                })
                .select()
                .single();
            if (error) throw error;
            
            if (input) input.value = '';
            
            var lista = document.getElementById('commentsList-' + productoId);
            if (lista) {
                var nombreCompleto = ((usuarioActual.nombres || '') + ' ' + (usuarioActual.apellidos || '')).trim() || 'Usuario';
                var inicial = nombreCompleto.charAt(0).toUpperCase();
                var foto = usuarioActual.foto_perfil || '';
                var fotoHtml = this.avatarHtml(foto, nombreCompleto, { tam: 36 });
                
                var htmlComentario = `
                    <div class="comment-item" id="comment-${comentario.id}" style="animation: aparecerComentario 0.3s ease;">
                        <div class="comment-avatar">${fotoHtml}</div>
                        <div class="comment-body">
                            <div class="comment-header">
                                <span class="comment-name">${this.escHtml(nombreCompleto)}</span>
                                <span class="comment-time">Ahora</span>
                            </div>
                            <div class="comment-text">${this.escHtml(texto)}</div>
                            <div class="comment-actions">
                                <button id="commentLikeBtn-${comentario.id}" onclick="PanelUsuario.likeComentario('${comentario.id}')"><i class="far fa-thumbs-up"></i> Me gusta <span id="commentLikesCount-${comentario.id}">0</span></button>
                                <button class="delete-btn" onclick="PanelUsuario.eliminarComentario('${comentario.id}')"><i class="fas fa-trash"></i> Eliminar</button>
                            </div>
                        </div>
                    </div>
                `;
                lista.insertAdjacentHTML('afterbegin', htmlComentario);
                // Quitar el mensaje "Sé el primero..."
                var emptyMsg = lista.querySelector('span');
                if (emptyMsg && emptyMsg.textContent.includes('primero')) emptyMsg.remove();
            }
            
            var countEl = document.getElementById('commentsCount-' + productoId);
            if (countEl) {
                var nuevoCount = this.actualizarContadorComentarios(productoId, 1);
                await supabase
                    .from('productos')
                    .update({ comentarios_count: nuevoCount })
                    .eq('id', productoId);
            }
            
        } catch (e) {
            console.error('enviarComentarioFB falló:', e);
            this.mostrarToast((e && e.code === '23514') ? '🚫 Este comentario contiene algo que no está permitido en remarket-db.' : 'Error al comentar: ' + ((e && e.message) || 'intenta de nuevo'));
        }
    },

    likeComentario: async function(comentarioId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var btn = document.getElementById('commentLikeBtn-' + comentarioId);
        var countEl = document.getElementById('commentLikesCount-' + comentarioId);
        if (btn) btn.disabled = true;
        try {
            var { data: existente } = await supabase.from('comentarios_likes').select('id').eq('usuario_id', usuarioActual.id).eq('comentario_id', comentarioId).maybeSingle();
            var count = parseInt((countEl && countEl.textContent) || '0', 10);
            if (existente) {
                await supabase.from('comentarios_likes').delete().eq('id', existente.id);
                count = Math.max(0, count - 1);
                if (btn) btn.classList.remove('active-like');
            } else {
                await supabase.from('comentarios_likes').insert({ usuario_id: usuarioActual.id, comentario_id: comentarioId });
                count = count + 1;
                if (btn) btn.classList.add('active-like');
            }
            if (countEl) countEl.textContent = count;
            supabase.from('comentarios').update({ likes_count: count }).eq('id', comentarioId).then(function(){}, function(){});
        } catch (e) {
            console.warn('remarket-db: error al dar like a comentario', comentarioId, e);
            this.mostrarToast('No se pudo dar me gusta: ' + (e.message || 'intenta de nuevo'));
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    // Suma o resta al contador de comentarios de una publicación y ajusta "comentario"/"comentarios". Devuelve el nuevo valor.
    actualizarContadorComentarios: function(productoId, delta) {
        var countEl = document.getElementById('commentsCount-' + productoId);
        var countBoxEl = document.getElementById('commentsCountBox-' + productoId);
        var labelEl = document.getElementById('commentsLabel-' + productoId);
        if (!countEl) return 0;
        var nuevo = Math.max(0, parseInt(countEl.textContent || '0', 10) + delta);
        countEl.textContent = nuevo;
        if (countBoxEl) countBoxEl.textContent = nuevo;
        if (labelEl) labelEl.textContent = nuevo === 1 ? 'comentario' : 'comentarios';
        return nuevo;
    },

    eliminarComentario: async function(comentarioId) {
        if (!confirm('¿Eliminar este comentario?')) return;
        try {
            var rDel = await supabase.from('comentarios').delete().eq('id', comentarioId);
            if (rDel.error) { this.mostrarToast('No se pudo eliminar el comentario'); return; } // antes mostraba "eliminado" aunque la base lo rechazara
            var el = document.getElementById('comment-' + comentarioId);
            var post = el && el.closest('.feed-post');
            if (post && post.dataset.id) this.actualizarContadorComentarios(post.dataset.id, -1);
            if (el) el.remove();
            this.mostrarToast('🗑️ Comentario eliminado');
        } catch (e) {
            this.mostrarToast('Error al eliminar');
        }
    },

    // === LIKES === [FASE 4.2 - Sistema de Likes]
    toggleLike: async function(productoId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var btn = document.getElementById('likeBtn-' + productoId);
        var countEl = document.getElementById('likesCount-' + productoId);
        if (btn) btn.disabled = true;
        try {
            var { data: existente } = await supabase.from('likes').select('id').eq('usuario_id', usuarioActual.id).eq('producto_id', productoId).maybeSingle();
            var count = parseInt((countEl && countEl.textContent) || '0', 10);
            if (existente) {
                await supabase.from('likes').delete().eq('id', existente.id);
                count = Math.max(0, count - 1);
                if (btn) { btn.classList.remove('active-like'); btn.innerHTML = '👍 Me gusta'; }
            } else {
                await supabase.from('likes').insert({ usuario_id: usuarioActual.id, producto_id: productoId });
                count = count + 1;
                if (btn) { btn.classList.add('active-like'); btn.innerHTML = '💜 Me gusta'; }
            }
            if (countEl) countEl.textContent = count;
            supabase.from('productos').update({ likes_count: count }).eq('id', productoId).then(function(){}, function(){});
        } catch (e) {
            console.warn('Error al dar like:', e);
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    // === GUARDAR FAVORITO === [FASE 4 - Favoritos]
    accionFeed: function(tipo, productoId) {
        if (tipo === 'save') {
            this.toggleFavorito(productoId);
        }
    },

    toggleFavorito: async function(productoId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var btn = document.getElementById('saveBtn-' + productoId);
        if (btn) btn.disabled = true;
        try {
            var { data: existente } = await supabase.from('favoritos').select('id').eq('usuario_id', usuarioActual.id).eq('producto_id', productoId).maybeSingle();
            if (existente) {
                await supabase.from('favoritos').delete().eq('id', existente.id);
                if (btn) { btn.classList.remove('active-like'); btn.innerHTML = '🔖 Guardar'; }
                this.mostrarToast('Quitado de favoritos');
            } else {
                await supabase.from('favoritos').insert({ usuario_id: usuarioActual.id, producto_id: productoId });
                if (btn) { btn.classList.add('active-like'); btn.innerHTML = '✅ Guardado'; }
                this.mostrarToast('🔖 Guardado en favoritos');
            }
        } catch (e) {
            this.mostrarToast('Error al guardar');
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    // === ACCIONES SOCIALES (Seguir, Bloquear, Preferido) === [FASE 5 - Funciones Sociales]
    // Cierra (nunca abre) el menú ⋯ de una publicación. Las acciones Seguir / Preferido / Bloquear lo llaman al terminar:
    // con toggleMenuAutor, si el menú ya se había cerrado al tocar la opción, lo volvía a abrir.
    cerrarMenuAutor: function(postId) {
        var el = document.getElementById('autorMenu-' + postId);
        if (el) el.classList.remove('abierto');
    },

    toggleMenuAutor: function(postId) {
        var el = document.getElementById('autorMenu-' + postId);
        if (!el) return;
        var abrir = !el.classList.contains('abierto');
        document.querySelectorAll('.autor-menu-dropdown.abierto').forEach(function(d) { d.classList.remove('abierto'); });
        if (abrir) el.classList.add('abierto');
    },

    toggleSeguir: async function(autorUid, postId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        if (autorUid === usuarioActual.id) { this.mostrarToast('No puedes seguirte a ti mismo'); return; }
        var btn = document.getElementById('seguirBtn-' + postId);
        try {
            var { data: existente } = await supabase.from('seguidores').select('id').eq('seguidor_id', usuarioActual.id).eq('seguido_id', autorUid).maybeSingle();
            if (existente) {
                await supabase.from('seguidores').delete().eq('id', existente.id);
                if (btn) btn.textContent = '➕ Seguir';
                this.mostrarToast('Dejaste de seguir a este usuario');
            } else {
                await supabase.from('seguidores').insert({ seguidor_id: usuarioActual.id, seguido_id: autorUid });
                if (btn) btn.textContent = '✅ Siguiendo';
                this.mostrarToast('👤 Ahora sigues a este usuario');
            }
        } catch (e) {
            this.mostrarToast('Error al seguir');
        }
        this.cerrarMenuAutor(postId);
    },

    toggleFavoritoUsuario: async function(autorUid, postId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        var btn = document.getElementById('prefBtn-' + postId);
        try {
            var { data: existente } = await supabase.from('usuarios_preferidos').select('id').eq('usuario_id', usuarioActual.id).eq('favorito_id', autorUid).maybeSingle();
            if (existente) {
                await supabase.from('usuarios_preferidos').delete().eq('id', existente.id);
                if (btn) btn.textContent = '⭐ Marcar preferido';
                this.mostrarToast('Quitado de preferidos');
            } else {
                await supabase.from('usuarios_preferidos').insert({ usuario_id: usuarioActual.id, favorito_id: autorUid });
                if (btn) btn.textContent = '✅ Es preferido';
                this.mostrarToast('⭐ Usuario marcado como preferido');
            }
        } catch (e) {
            this.mostrarToast('Error al marcar preferido');
        }
        this.cerrarMenuAutor(postId);
    },

    toggleBloqueado: async function(autorUid, postId) {
        if (!usuarioActual) { toggleAuthModal(true); return; }
        if (!confirm('¿Bloquear a este usuario? Ya no verás sus publicaciones en tu feed.')) return;
        try {
            await supabase.from('bloqueados').insert({ bloqueador_id: usuarioActual.id, bloqueado_id: autorUid });
            this._bloqueadosCache = null;
            this.limpiarCacheFeed();
            this.mostrarToast('🚫 Usuario bloqueado');
            this.cerrarMenuAutor(postId);
            this.cargarFeed();
        } catch (e) {
            this.mostrarToast('Error al bloquear');
        }
    },
});
