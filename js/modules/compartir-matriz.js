// ============================================
// Compartir: matriz de personas. Se dibuja en el centro del muro, dentro de la opción «Promocionar» de compartir-muro.js.
// Usa el MISMO motor que Buscar Personas (motor-busqueda-personas*.js): bloqueos, ciudad/país, publicaciones aprobadas.
// Cada fila: quién es, dónde está, qué vende, qué tan activa está (vistas y «me gusta» de sus anuncios aprobados).
// Primera versión: acción «Mensaje» (el mensaje privado de siempre). Contacto externo y Muro quedan para después.
// NUNCA muestra correo, teléfono ni medios de contacto. El asistente de la derecha lo guía con textos fijos (sin IA).
// Va ANTES de compartir-muro.js en index.html.
// ============================================
var CompartirMatriz = (function () {
    'use strict';

    var POR_PAGINA = 5;
    var MAX_POR_ENVIO = 10;   // tope suave de la pantalla; el límite real por día irá en la base (paso siguiente)
    var RUBROS = ['Tecnología', 'Hogar', 'Ropa', 'Deportes', 'Vehículos', 'Agro', 'Servicios', 'Libros'];
    var DIA = 86400000;

    var TEXTOS = {
        es: {
            buscar: 'Escribe un nombre, un lugar o un rubro…', rubro: 'Todos los rubros', lugar: 'Dónde buscar',
            miCiudad: 'Mi ciudad', miRegion: 'Mi región', miPais: 'Mi país', mundo: 'Todo el mundo',
            cargando: 'Buscando…', personas1: '1 persona', personasN: '{n} personas', toca: 'Toca a quién enviar.',
            masDe: 'Se muestran las {n} más relevantes. Afina por rubro o nombre para ver otras.',
            vende: 'Vende', sinAnuncios: 'Sin anuncios todavía', anuncio1: '1 anuncio', anunciosN: '{n} anuncios',
            vistas: 'vistas', gusta: 'me gusta', nuevo: 'Nuevo en la página',
            hoy: 'Activo hoy', semana: 'Activo esta semana', mes: 'Activo este mes', antiguo: 'Hace más de un mes',
            anterior: 'Anterior', siguiente: 'Siguiente', pagina: 'Página {a} de {b}',
            elegir: 'Elegir', elegida: 'Elegida', enviar0: 'Elige a alguien', enviar1: 'Enviar a 1 persona', enviarN: 'Enviar a {n} personas',
            enviando: 'Enviando…', tope: 'Puedes elegir hasta {n} personas por envío.',
            vacioSin: 'No encontré personas con esa búsqueda.', errorDatos: 'No pude cargar las personas. Revisa tu conexión e inténtalo de nuevo.',
            sinSesion: 'Inicia sesión para buscar personas.',
            asistInicio: 'Aquí eliges a quién enviárselo. Empiezo por {lugar}. Toca a una persona y pulsa Enviar.',
            asistInicioSinLugar: 'Aquí eliges a quién enviárselo. Toca a una persona y pulsa Enviar. Puedes afinar por rubro o escribir un nombre.',
            asistLugar: 'Mostrando personas de {lugar}.', asistResultados: 'Encontré {n}. Toca a quien quieras; puedes elegir varias.',
            asistVacio: 'No hay nadie con esa búsqueda. Prueba "Todo el mundo" o quita el rubro.', asistElegida: 'Vas a enviar {t} a {q}. Cuando quieras, pulsa Enviar.',
            asistEnviado: '✅ Listo, lo envié. Puedes elegir a otras personas si quieres.', asistError: 'No se pudo enviar. Inténtalo de nuevo en un momento.',
            asistTope: 'Por ahora puedes elegir hasta {n} personas por envío.'
        },
        en: {
            buscar: 'Type a name, a place or a category…', rubro: 'All categories', lugar: 'Where to search',
            miCiudad: 'My city', miRegion: 'My region', miPais: 'My country', mundo: 'Worldwide',
            cargando: 'Searching…', personas1: '1 person', personasN: '{n} people', toca: 'Tap who to send it to.',
            masDe: 'Showing the {n} most relevant. Narrow by category or name to see others.',
            vende: 'Sells', sinAnuncios: 'No listings yet', anuncio1: '1 listing', anunciosN: '{n} listings',
            vistas: 'views', gusta: 'likes', nuevo: 'New on the site',
            hoy: 'Active today', semana: 'Active this week', mes: 'Active this month', antiguo: 'Over a month ago',
            anterior: 'Previous', siguiente: 'Next', pagina: 'Page {a} of {b}',
            elegir: 'Choose', elegida: 'Chosen', enviar0: 'Choose someone', enviar1: 'Send to 1 person', enviarN: 'Send to {n} people',
            enviando: 'Sending…', tope: 'You can choose up to {n} people per send.',
            vacioSin: 'I found no people for that search.', errorDatos: 'I could not load people. Check your connection and try again.',
            sinSesion: 'Sign in to search for people.',
            asistInicio: 'Here you choose who to send it to. I start with {lugar}. Tap a person and press Send.',
            asistInicioSinLugar: 'Here you choose who to send it to. Tap a person and press Send. You can narrow by category or type a name.',
            asistLugar: 'Showing people from {lugar}.', asistResultados: 'I found {n}. Tap whoever you want; you can choose several.',
            asistVacio: 'Nobody matches. Try "Worldwide" or remove the category.', asistElegida: 'You will send {t} to {q}. Press Send when ready.',
            asistEnviado: '✅ Done, it is sent. You can pick other people if you like.', asistError: 'It could not be sent. Try again in a moment.',
            asistTope: 'For now you can choose up to {n} people per send.'
        }
    };

    function idioma() {
        try { var i = (typeof idiomaDetectado !== 'undefined' && idiomaDetectado) || ''; return i === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; }
    }
    function tx(k, vars, lang) {
        var d = TEXTOS[lang || idioma()] || TEXTOS.es;
        var s = d[k] != null ? d[k] : TEXTOS.es[k];
        if (s == null) return k;
        Object.keys(vars || {}).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
        return s;
    }

    // ---------- piezas puras (se prueban en Node) ----------
    function norm(t) { return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }

    // Qué tan activa está la persona. Sin dato de conexión devuelve null (no se muestra nada, no se inventa).
    function etiquetaActividad(ultimaConexion, ahora) {
        if (!ultimaConexion) return null;
        var t = new Date(ultimaConexion).getTime();
        if (!isFinite(t)) return null;
        var dif = (ahora == null ? Date.now() : ahora) - t;
        if (dif < 0) dif = 0;
        if (dif < DIA) return 'hoy';
        if (dif < 7 * DIA) return 'semana';
        if (dif < 30 * DIA) return 'mes';
        return 'antiguo';
    }

    // Suma lo público de sus anuncios aprobados y válidos. `valida` es MotorBusquedaPersonas.publicacionValida.
    function resumenAnuncios(usuarioId, productos, valida) {
        var mios = (productos || []).filter(function (p) { return p && p.usuario_id === usuarioId && (!valida || valida(p)); });
        var rubros = {}, vistas = 0, likes = 0;
        mios.forEach(function (p) {
            var c = String(p.categoria || '').trim();
            var n = norm(c);
            if (c && n !== 'general' && n !== 'otros' && n !== 'null' && n !== 'undefined') rubros[c] = (rubros[c] || 0) + 1;
            vistas += Number(p.vistas) || 0;
            likes += Number(p.likes_count) || 0;
        });
        var top = Object.keys(rubros).sort(function (a, b) { return rubros[b] - rubros[a] || (a < b ? -1 : 1); }).slice(0, 2);
        return { anuncios: mios.length, rubros: top, vistas: vistas, likes: likes };
    }

    function nombreDe(p) {
        var n = ((p.nombres || '') + ' ' + (p.apellidos || '')).trim();
        return n || p.nombre_usuario || 'Usuario';
    }

    // Fila lista para dibujar a partir de la persona que devuelve el motor.
    function armarFila(persona, datos, valida, ahora) {
        var perfil = ((datos && datos.perfiles) || []).filter(function (u) { return u.id === persona.id; })[0] || {};
        var r = resumenAnuncios(persona.id, datos && datos.productos, valida);
        var ub = persona.ubicacion || {};
        return {
            id: persona.id, nombre: nombreDe(persona), foto: persona.foto_perfil || null,
            ciudad: ub.ciudad || '', pais: ub.pais || '',
            anuncios: r.anuncios, rubros: r.rubros, vistas: r.vistas, likes: r.likes,
            actividad: etiquetaActividad(perfil.ultima_conexion, ahora)
        };
    }

    // Texto que entiende el motor: el rubro elegido + lo que escribió la persona.
    function armarTexto(rubro, escrito) {
        return [rubro || '', String(escrito || '').trim()].filter(Boolean).join(' ').trim();
    }

    function paginar(lista, pagina, porPagina) {
        porPagina = porPagina || POR_PAGINA;
        var paginas = Math.max(1, Math.ceil((lista || []).length / porPagina));
        var p = Math.min(Math.max(1, pagina || 1), paginas);
        return { items: (lista || []).slice((p - 1) * porPagina, p * porPagina), pagina: p, paginas: paginas };
    }

    function iniciales(nombre) {
        var partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
        return ((partes[0] || '?').charAt(0) + (partes.length > 1 ? partes[partes.length - 1].charAt(0) : '')).toUpperCase();
    }

    // ---------- pantalla ----------
    function el(tag, props, hijos) {
        var e = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            if (k === 'class') e.className = props[k];
            else if (k === 'style') e.style.cssText = props[k];
            else e[k] = props[k];
        });
        (hijos || []).forEach(function (h) { e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
        return e;
    }

    function estilos() {
        if (document.getElementById('cmx-estilo')) return;
        var s = document.createElement('style'); s.id = 'cmx-estilo';
        s.textContent = '.cmx-zonas{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}' +
            '.cmx-zona{border:1.5px solid #8B5CF6;background:#fff;color:#6D28D9;border-radius:16px;padding:6px 12px;font-size:12px;cursor:pointer}' +
            '.cmx-zona[aria-pressed=true]{background:#8B5CF6;color:#fff}' +
            '.cmx-fila{display:grid;grid-template-columns:1fr;gap:6px;margin:8px 0}' +
            '.cmx-card{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;border:1.5px solid #E5E7EB;background:#fff;border-radius:12px;padding:10px;cursor:pointer;font:inherit;color:#1F2937;box-sizing:border-box}' +
            '.cmx-card[aria-pressed=true]{border-color:#7C3AED;background:#EDE9FE}' +
            '.cmx-av{flex:none;width:36px;height:36px;border-radius:50%;background:#DDD6FE;color:#4C1D95;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;overflow:hidden}' +
            '.cmx-av img{width:100%;height:100%;object-fit:cover}' +
            '.cmx-cuerpo{flex:1;min-width:0}.cmx-nom{font-weight:600;font-size:14px;overflow-wrap:anywhere}' +
            '.cmx-sub{font-size:12px;color:#6b7280;margin-top:2px}.cmx-act{font-size:12px;margin-top:2px}' +
            '.cmx-act .hoy{color:#15803D}.cmx-act .semana{color:#B45309}.cmx-act .mes{color:#6b7280}.cmx-act .antiguo{color:#6b7280}' +
            '.cmx-marca{flex:none;font-size:12px;color:#6b7280;align-self:center}.cmx-card[aria-pressed=true] .cmx-marca{color:#5B21B6;font-weight:600}' +
            '.cmx-pie{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0;font-size:12px;color:#6b7280}' +
            '.cmx-pie button{border:1px solid #D1D5DB;background:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-size:12px}.cmx-pie button[disabled]{opacity:.5;cursor:default}' +
            '.cmx-estado{font-size:13px;margin:6px 0;min-height:18px}.cmx-nota{font-size:12px;color:#6b7280;margin:4px 0}' +
            '.cmx-enviar{width:100%;border:0;border-radius:10px;background:#7C3AED;color:#fff;font-weight:600;font-size:14px;padding:12px 16px;cursor:pointer;margin-top:6px}.cmx-enviar[disabled]{background:#D1D5DB;color:#4B5563;cursor:default}' +
            '.cmx-caja input[type=text],.cmx-caja select{width:100%;box-sizing:border-box;border:1px solid #D1D5DB;border-radius:8px;padding:8px;font:inherit;margin-bottom:6px}' +
            '@media (min-width:700px){.cmx-fila{grid-template-columns:1fr 1fr}}';
        document.head.appendChild(s);
    }

    // opciones: { id, titulo() , decir(texto, botones), alEnviado() }
    function crear(opciones) {
        estilos();
        var Datos = (typeof MotorBusquedaPersonasDatos !== 'undefined') ? MotorBusquedaPersonasDatos : null;
        var Motor = (typeof MotorBusquedaPersonas !== 'undefined') ? MotorBusquedaPersonas : null;
        var st = { nivel: 'local', rubro: '', texto: '', filas: [], total: 0, pagina: 1, elegidos: {}, nombres: {}, cargando: false, turno: 0, saludo: false, enviando: false, espera: null, tiempo: null };
        var decir = opciones.decir || function () {};
        var tituloAnuncio = function () { return (opciones.titulo && opciones.titulo()) || ''; };

        var caja = el('div', { class: 'cmx-caja' });
        var entrada = el('input', { type: 'text', placeholder: tx('buscar'), autocomplete: 'off', maxLength: 80 });
        entrada.setAttribute('aria-label', tx('buscar'));
        var selRubro = el('select', {}, [el('option', { value: '', textContent: tx('rubro') })].concat(RUBROS.map(function (r) { return el('option', { value: r, textContent: r }); })));
        selRubro.setAttribute('aria-label', tx('rubro'));
        var zonas = el('div', { class: 'cmx-zonas', role: 'group' });
        zonas.setAttribute('aria-label', tx('lugar'));
        var estado = el('div', { class: 'cmx-estado' });
        estado.setAttribute('aria-live', 'polite');
        var lista = el('div', { class: 'cmx-fila' });
        var pie = el('div', { class: 'cmx-pie' });
        var nota = el('div', { class: 'cmx-nota' });
        var enviar = el('button', { type: 'button', class: 'cmx-enviar', textContent: tx('enviar0') });
        enviar.disabled = true;
        caja.append(entrada, selRubro, zonas, estado, lista, pie, nota, enviar);

        function usuario() { return (typeof usuarioActual !== 'undefined') ? usuarioActual : null; }
        function nombreLugar(nivel) {
            var u = usuario() || {};
            if (nivel === 'local') return u.ciudad || tx('miCiudad');
            if (nivel === 'pais') return u.pais || tx('miPais');
            if (nivel === 'regional') return tx('miRegion');
            return tx('mundo');
        }
        function pintarZonas(conteos) {
            zonas.textContent = '';
            [['local', 'miCiudad'], ['regional', 'miRegion'], ['pais', 'miPais'], ['mundial', 'mundo']].forEach(function (z) {
                var nivel = z[0];
                var u = usuario() || {};
                var base = nivel === 'local' ? (u.ciudad || tx(z[1])) : nivel === 'pais' ? (u.pais || tx(z[1])) : tx(z[1]);
                var n = conteos && conteos[nivel];
                var b = el('button', { type: 'button', class: 'cmx-zona', textContent: base + (typeof n === 'number' ? ' (' + n + ')' : '') });
                b.setAttribute('aria-pressed', st.nivel === nivel ? 'true' : 'false');
                b.onclick = function () {
                    st.nivel = nivel; st.pagina = 1;
                    pintarZonas(st.conteos);
                    buscar(true);
                };
                zonas.appendChild(b);
            });
        }

        function pintar() {
            var pag = paginar(st.filas, st.pagina, POR_PAGINA);
            st.pagina = pag.pagina;
            lista.textContent = '';
            pag.items.forEach(function (f) {
                var on = !!st.elegidos[f.id];
                var av = el('div', { class: 'cmx-av' });
                if (f.foto) { var im = el('img', { alt: '' }); im.src = f.foto; av.appendChild(im); } else av.textContent = iniciales(f.nombre);
                var lugar = [f.ciudad, f.pais].filter(Boolean).join(', ');
                var vende = f.anuncios
                    ? tx('vende') + ': ' + (f.rubros.length ? f.rubros.join(', ') + ' · ' : '') + (f.anuncios === 1 ? tx('anuncio1') : tx('anunciosN', { n: f.anuncios }))
                    : tx('sinAnuncios');
                var act = el('div', { class: 'cmx-act' });
                if (f.actividad) act.appendChild(el('span', { class: f.actividad, textContent: tx(f.actividad) }));
                if (f.anuncios) act.appendChild(document.createTextNode((f.actividad ? ' · ' : '') + f.vistas + ' ' + tx('vistas') + ' · ' + f.likes + ' ' + tx('gusta')));
                else if (!f.actividad) act.appendChild(document.createTextNode(tx('nuevo')));
                var cuerpo = el('div', { class: 'cmx-cuerpo' }, [
                    el('div', { class: 'cmx-nom', textContent: f.nombre }),
                    el('div', { class: 'cmx-sub', textContent: (lugar ? lugar + ' · ' : '') + vende }),
                    act
                ]);
                var card = el('button', { type: 'button', class: 'cmx-card' }, [av, cuerpo, el('span', { class: 'cmx-marca', textContent: on ? '✅ ' + tx('elegida') : '○ ' + tx('elegir') })]);
                card.setAttribute('aria-pressed', on ? 'true' : 'false');
                card.onclick = function () { alternar(f); };
                lista.appendChild(card);
            });
            pie.textContent = '';
            if (st.filas.length > POR_PAGINA) {
                var ant = el('button', { type: 'button', textContent: '← ' + tx('anterior') });
                var sig = el('button', { type: 'button', textContent: tx('siguiente') + ' →' });
                ant.disabled = pag.pagina <= 1; sig.disabled = pag.pagina >= pag.paginas;
                ant.onclick = function () { st.pagina--; pintar(); };
                sig.onclick = function () { st.pagina++; pintar(); };
                pie.append(ant, el('span', { textContent: tx('pagina', { a: pag.pagina, b: pag.paginas }) }), sig);
            }
            nota.textContent = st.total > st.filas.length ? tx('masDe', { n: st.filas.length }) : '';
            pintarEnviar();
        }

        function pintarEnviar() {
            var n = Object.keys(st.elegidos).length;
            enviar.disabled = !n || st.enviando;
            enviar.textContent = st.enviando ? tx('enviando') : (!n ? tx('enviar0') : (n === 1 ? tx('enviar1') : tx('enviarN', { n: n })));
        }

        function alternar(f) {
            if (st.elegidos[f.id]) { delete st.elegidos[f.id]; delete st.nombres[f.id]; }
            else {
                if (Object.keys(st.elegidos).length >= MAX_POR_ENVIO) { decir(tx('asistTope', { n: MAX_POR_ENVIO })); estado.textContent = tx('tope', { n: MAX_POR_ENVIO }); return; }
                st.elegidos[f.id] = true; st.nombres[f.id] = f.nombre;
                var nombres = Object.keys(st.nombres).map(function (k) { return st.nombres[k]; });
                var quien = nombres.length <= 2 ? nombres.join(' y ') : nombres.slice(0, 2).join(', ') + ' +' + (nombres.length - 2);
                decir(tx('asistElegida', { t: tituloAnuncio() ? '«' + tituloAnuncio() + '»' : '', q: quien }).replace('  ', ' '));
            }
            pintar();
        }

        async function buscar(avisar) {
            if (!Datos || !Motor) { estado.textContent = tx('errorDatos'); return; }
            var u = usuario();
            if (!u || !u.id) { estado.textContent = tx('sinSesion'); return; }
            var mio = ++st.turno;
            estado.textContent = tx('cargando');
            var texto = armarTexto(st.rubro, st.texto);
            var nivel = st.nivel;
            try {
                var ctx = { canal: 'compartirMatriz', permitirApellidos: true };
                if (nivel !== 'mundial') ctx.nivelZona = nivel;
                // sin texto y sin zona (todo el mundo) se listan las personas más nuevas, igual que «gente nueva» en Buscar Personas
                var r = await Datos.buscar(texto || (nivel === 'mundial' ? 'gente nueva' : ''), ctx);
                if (mio !== st.turno || (r && r.descartada)) return;
                var datos = await Datos.leerDatos();
                if (mio !== st.turno) return;
                st.filas = ((r && r.personas) || []).map(function (p) { return armarFila(p, datos, Motor.publicacionValida); });
                st.total = (r && r.total) || st.filas.length;
                st.pagina = 1;
                // los elegidos que ya no aparecen se mantienen (se eligieron a propósito)
                if (!st.filas.length) {
                    estado.textContent = (r && r.mensaje) || tx('vacioSin');
                    if (avisar) decir(tx('asistVacio'));
                } else {
                    estado.textContent = (st.total === 1 ? tx('personas1') : tx('personasN', { n: st.total })) + ' · ' + tx('toca');
                    if (avisar) decir(tx('asistResultados', { n: st.total === 1 ? tx('personas1') : tx('personasN', { n: st.total }) }));
                }
                pintar();
            } catch (e) {
                if (mio !== st.turno) return;
                console.warn('remarket-db: no se pudo armar la matriz de personas.', e);
                st.filas = []; st.total = 0; pintar();
                estado.textContent = tx('errorDatos');
            }
        }

        async function cargarConteos() {
            try { st.conteos = Datos && Datos.conteos ? await Datos.conteos({}) : null; } catch (e) { st.conteos = null; }
            pintarZonas(st.conteos);
        }

        entrada.oninput = function () {
            clearTimeout(st.espera);
            st.espera = setTimeout(function () { st.texto = entrada.value; buscar(false); }, 400);
        };
        selRubro.onchange = function () { st.rubro = selRubro.value; buscar(true); };

        enviar.onclick = async function () {
            var ids = Object.keys(st.elegidos);
            if (!ids.length || st.enviando || typeof PanelUsuario === 'undefined') return;
            st.enviando = true; pintarEnviar();
            var alerta = document.getElementById('compartirAlert');
            if (alerta) { alerta.style.display = 'none'; alerta.textContent = ''; }
            var tituloEl = document.getElementById('compartirPreviewTitulo');
            if (tituloEl) tituloEl.textContent = tituloAnuncio() || tituloEl.textContent;
            PanelUsuario._productoCompartiendo = opciones.id;
            PanelUsuario._destinatariosSeleccionados = ids.map(function (i) { return { id: i, nombre: st.nombres[i] }; });
            var fallo = false;
            try { await PanelUsuario.enviarCompartirMensajePrivado(); } catch (e) { fallo = true; }
            if (alerta && alerta.style.display === 'block') fallo = true;   // ese método avisa sus errores ahí
            st.enviando = false;
            if (fallo) { estado.textContent = tx('asistError'); decir(tx('asistError')); pintarEnviar(); return; }
            st.elegidos = {}; st.nombres = {};
            decir(tx('asistEnviado'));
            pintar();
            if (opciones.alEnviado) opciones.alEnviado();
        };

        function alMostrar() {
            if (!st.saludo) {
                st.saludo = true;
                pintarZonas(null);
                var u = usuario() || {};
                decir(u.ciudad ? tx('asistInicio', { lugar: u.ciudad }) : tx('asistInicioSinLugar'));
                cargarConteos();
                buscar(false);
            }
        }

        return { elemento: caja, alMostrar: alMostrar, _estado: st };
    }

    var api = { crear: crear, etiquetaActividad: etiquetaActividad, resumenAnuncios: resumenAnuncios, armarFila: armarFila, armarTexto: armarTexto, paginar: paginar, iniciales: iniciales, POR_PAGINA: POR_PAGINA, MAX_POR_ENVIO: MAX_POR_ENVIO, RUBROS: RUBROS };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    return api;
})();
