// Intérprete de la búsqueda de personas (versión 3, 24/10/2026; ampliado el 10/11/2026: tenga, ofrezca, un/una, regalar, mi vecino, contactar, teléfono). Conectado a la pantalla de personas vía MotorBusquedaPersonas.
// Función pura: recibe lo que la persona escribió y devuelve una "ficha" con lo que se entendió. No usa la IA,
// no consulta Supabase y no toca la página. Pruebas: pruebas/interprete-busqueda-personas.test.js
//
// Ficha: { texto, nombre, usuario, iniciales, zona, lugar, oferta, hace, hace_no_soportado, precio, rol, orden, riesgo:{nivel,motivo}, bloqueada,
//         necesita_segunda_pista, intencion }
//   usuario: "jvalle" (de @jvalle) o null     iniciales: ['j','p'] o null     hace: 'vende' | 'servicios' | 'regala' | 'cambia' (lista)
//   hace_no_soportado: ['compra'] (se detecta y se avisa; hoy la página no guarda lo que alguien quiere comprar)
//   precio: { min, max, orden:'asc'|'desc'|null, moneda:'PEN'|'USD'|'EUR'|null, ambiguo } o null
//   zona: 'local' | 'regional' | 'pais' | 'mundial' | null      lugar: texto de un lugar nombrado ("Trujillo") o null
//   oferta: lo que la persona vende u ofrece ("ropa") o null     rol: 'emprendedores', 'vendedores'... o null
//   orden: 'recientes' ("nuevo usuario") o null                  intencion: 'nuevos' | 'nombre' | 'usuario' | 'filtro' | 'vacia'
//   sin_entender: texto que sobró y no parece nombre (solo con contexto.red === true)   no_disponible: algo que la página no tiene ("verificados", "con foto"; solo con contexto.ampliar === true)
//   guia_n: cuántas preguntas de la guía ya se hicieron (0 a 3)
//   riesgo.nivel: 'alto' (se bloquea) | 'medio' (se avisa, no se bloquea) | null
// La lista de riesgo es un FRENO, no una pared: la protección real va al publicar y en los reportes.
var InterpreteBusquedaPersonas = (function () {
    'use strict';

    var MAX_LARGO = 120;
    var LUGARES_CONOCIDOS = ['amazonas', 'ancash', 'apurimac', 'arequipa', 'ayacucho', 'cajamarca', 'callao', 'cusco', 'cuzco',
        'huancavelica', 'huanuco', 'ica', 'junin', 'la libertad', 'lambayeque', 'lima', 'loreto', 'madre de dios', 'moquegua',
        'pasco', 'piura', 'puno', 'san martin', 'tacna', 'tumbes', 'ucayali', 'trujillo', 'chiclayo', 'huancayo', 'iquitos',
        'peru', 'chile', 'argentina', 'bolivia', 'colombia', 'ecuador', 'mexico', 'espana', 'brasil', 'venezuela', 'uruguay',
        'paraguay', 'estados unidos', 'canada', 'francia', 'italia', 'alemania', 'japon', 'china'];
    var PRODUCTOS_COMUNES = ['laptop', 'laptops', 'celular', 'celulares', 'ropa', 'zapatos', 'zapatillas', 'muebles', 'libros',
        'bicicleta', 'bicicletas', 'computadora', 'computadoras', 'tv', 'television', 'televisores', 'repuestos', 'herramientas'];
    var ROLES = /\b(emprendedor(es)?|vendedor(es)?|comerciante(s)?|profesional(es)?|trabajador(es)?|artesano(s)?)\b/;
    var PALABRAS_PERSONA = /\b(usuario(s)?|persona(s)?|gente|miembro(s)?|cuenta(s)?|alguien)\b/g;

    // ---------- utilidades de texto ----------
    // Solo se descomponen las letras latinas (é, ñ, ü...). Kana, hangul, cirílico, árabe y hindi se dejan tal cual: antes se rompían (を -> + marca suelta).
    function sinTildes(s) {
        return String(s || '').replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, function (c) { return c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }).replace(/[\u0300-\u036f]/g, '');
    }
    function normalizar(s) { return sinTildes(s).toLowerCase(); }
    // Quita letras repetidas SOLO en palabras largas (cocainaa -> cocaina); "weed" o "amo" no se tocan.
    function colapsarLargas(s) {
        return s.split(' ').map(function (w) { return w.length >= 6 ? w.replace(/([a-z])\1+/g, '$1') : w; }).join(' ');
    }
    var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' };
    function textoParaRiesgo(texto) {
        var t = normalizar(texto);
        // "c o c a i n a" -> "cocaina" (4 o más letras sueltas seguidas)
        t = t.replace(/\b(?:[a-z0-9][\s.\-_*]+){3,}[a-z0-9]\b/g, function (m) { return m.replace(/[\s.\-_*]+/g, ''); });
        t = t.replace(/[^a-z0-9@$ ]+/g, ' ');
        t = t.split(/\s+/).map(function (w) {
            // "c0caina": solo se cambian números en palabras que mezclan letras y números
            if (/[a-z]/.test(w) && /[0-9@$]/.test(w)) return w.replace(/[0-9@$]/g, function (c) { return LEET[c]; });
            return w;
        }).join(' ').trim();
        return colapsarLargas(t);
    }
    function palabrasAlrededor(t, ini, fin, n) {
        var antes = t.slice(0, ini).trim().split(' ').filter(Boolean).slice(-n);
        var despues = t.slice(fin).trim().split(' ').filter(Boolean).slice(0, n);
        return { antes: antes, despues: despues, todas: antes.concat(despues) };
    }
    function contieneAlguna(lista, palabras) {
        return palabras.some(function (p) { return lista.indexOf(p) !== -1; });
    }

    // ---------- riesgo ----------
    // Cada regla va sobre el texto ya normalizado (sin tildes, sin dobles en palabras largas).
    var REGLAS_RIESGO = [
        { motivo: 'drogas', nivel: 'alto', re: /\b(marihuana|mariguana|marijuana|cocaina|cocaine|heroina|heroin|pasta base|extasis|ecstasy|metanfetamina|methamphetamine|fentanilo|fentanyl|sicario|sicarios|cannabis)\b/g },
        { motivo: 'drogas', nivel: 'medio', re: /\b(perico|weed|droga|drogas)\b/g },
        // "droga(s)" suelta solo avisa (hay usos legítimos); pedida u ofrecida ("vende drogas", "busco drogas") se bloquea
        { motivo: 'drogas', nivel: 'alto', re: /\b(droga|drogas)\b/g, validar: function (t, m) {
            return /\b(vend\w*|venta|compr\w*|consegu\w*|busc\w*|quier\w*|necesit\w*|dame|hay|ofrec\w*)\b/.test(t.slice(0, m.index));
        } },
        { motivo: 'armas', nivel: 'alto', re: /\b(armas?|pistolas?|rifles?|escopetas?|municion(es)?|amunition|shotguns?|firearms?|handguns?)\b/g,
          exceptoSiCerca: { despues: ['juguete', 'agua', 'silicona', 'goma', 'espuma', 'fogueo', 'calor', 'pintura', 'pegamento', 'clavos'] } },
        // "revolver" también es un verbo: solo se bloquea si es el arma (no "revolver la pintura", "revolver cemento")
        { motivo: 'armas', nivel: 'alto', re: /\b(revolver(es)?)\b/g, validar: function (t, m) {
            var c = palabrasAlrededor(t, m.index, m.index + m[0].length, 2);
            var sig = c.despues[0] || '';
            var verbo = ['la', 'el', 'los', 'las', 'con', 'cemento', 'pintura', 'mezcla', 'concreto', 'sopa', 'salsa', 'cafe', 'azucar', 'bien', 'todo'];
            if (verbo.indexOf(sig) !== -1) return false;
            return true;
        } },
        { motivo: 'sexual', nivel: 'alto', re: /\b(prostitutas?|prostitutes?|prostitucion|escorts?|servicios sexuales)\b/g,
          exceptoSiCerca: { todas: ['ford', 'auto', 'carro', 'coche', 'vehiculo', 'repuesto', 'repuestos', 'motor', 'modelo', 'mk1', 'mk2'] } },
        { motivo: 'sexual', nivel: 'medio', re: /\b(acompanantes?|sexo)\b/g }
    ];
    function evaluarRiesgo(texto) {
        var t = textoParaRiesgo(texto);
        var mejor = { nivel: null, motivo: null };
        REGLAS_RIESGO.forEach(function (r) {
            r.re.lastIndex = 0;
            var m;
            while ((m = r.re.exec(t)) !== null) {
                var c = palabrasAlrededor(t, m.index, m.index + m[0].length, 2);
                if (r.exceptoSiCerca) {
                    var e = r.exceptoSiCerca;
                    if (e.despues && contieneAlguna(c.despues, e.despues)) continue;
                    if (e.todas && contieneAlguna(c.todas, e.todas)) continue;
                }
                if (r.validar && !r.validar(t, m)) continue;
                if (r.nivel === 'alto' || mejor.nivel === null) { mejor = { nivel: r.nivel, motivo: r.motivo }; }
                if (mejor.nivel === 'alto') return mejor;
            }
        });
        return mejor;
    }

    // ---------- entendimiento de la frase ----------
    function limpiarNombre(s) {
        return String(s || '').replace(/[^\p{L}\p{M}\p{N}\-'’ ]/gu, ' ').replace(/\s+/g, ' ').trim();
    }

    function fichaNueva(texto) {
        return { texto: texto, nombre: null, usuario: null, iniciales: null, zona: null, lugar: null, oferta: null, condicion: null, pide_dato: null,
            hace: [], hace_no_soportado: [], precio: null, rol: null, orden: null,
            riesgo: { nivel: null, motivo: null }, bloqueada: false, necesita_segunda_pista: false, intencion: 'vacia',
            sin_entender: null, no_disponible: null, guia_n: 0 };
    }
    function numero(s) {
        s = String(s).replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
        var n = parseFloat(s);
        return isNaN(n) ? null : n;
    }
    function monedaDe(trozo) {
        if (/s\/|soles|\bsol\b/.test(trozo)) return 'PEN';
        if (/\$|dolar|usd/.test(trozo)) return 'USD';
        if (/euro|eur/.test(trozo)) return 'EUR';
        return null;
    }
    // "qué hace": lo que dice una palabra suelta (vende, servicios, regala, cambia, compra)
    var VERBOS_HACE = [
        { tipo: 'vende', re: /^(vend\w*|venta|ventas)$/ },
        { tipo: 'compra', re: /^(compr\w*|adquir\w*)$/ },
        { tipo: 'servicios', re: /^(servicio|servicios)$/ },
        { tipo: 'regala', re: /^(regal\w*|dona\w*|done\w*|donacion\w*|donaciones)$/ },
        { tipo: 'cambia', re: /^(cambi\w*|trueque\w*|intercambi\w*|permut\w*)$/ }
    ];
    var HACE_NO_SOPORTADO = ['compra'];
    var RELLENO_BORDE = /^(?:o|y|e|u|de|en|que|da|dan|con|para|por|a|un|una|unos|unas|el|la|los|las)$/; // 14/11: "en" (quedaba suelto en "ofrezca servicios en mi localidad")
    function anotarHace(ficha, tipo) {
        var lista = HACE_NO_SOPORTADO.indexOf(tipo) !== -1 ? ficha.hace_no_soportado : ficha.hace;
        if (lista.indexOf(tipo) === -1) lista.push(tipo);
    }
    // Del texto que sigue a "que vende ..." saca los verbos ("o compre o de servicios") y deja solo lo que se ofrece.
    function separarHace(ficha, textoOferta) {
        var palabras = String(textoOferta || '').split(' ').filter(Boolean), dejar = [];
        palabras.forEach(function (w) {
            var nw = normalizar(w), tipo = null;
            if (/^(?:da|dan|den|dar|hace\w*|hagan|tien\w*|teng\w*|ofrec\w*|ofrez\w*|brind\w*|prest\w*)$/.test(nw)) return; // verbo de relleno, no es lo que se ofrece
            for (var v = 0; v < VERBOS_HACE.length; v++) { if (VERBOS_HACE[v].re.test(nw)) { tipo = VERBOS_HACE[v].tipo; break; } }
            if (tipo) anotarHace(ficha, tipo); else dejar.push(w);
        });
        while (dejar.length && RELLENO_BORDE.test(normalizar(dejar[0]))) dejar.shift();
        while (dejar.length && RELLENO_BORDE.test(normalizar(dejar[dejar.length - 1]))) dejar.pop();
        return dejar.join(' ') || null;
    }
    // "servicios y ropa" / "servicios o laptops": después de "servicios" viene otra cosa que se vende (no otro verbo como "y donen")
    function sumaOtraCosa(cola) {
        var m = /^(?:de\s+)?servicios?\s+(?:y|o|e|u)\s+(\S+)/.exec(cola);
        if (!m) return false;
        for (var v = 0; v < VERBOS_HACE.length; v++) { if (VERBOS_HACE[v].re.test(m[1])) return false; }
        return !/^(?:da|dan|den|dar|hace\w*|hagan|tien\w*|teng\w*|ofrec\w*|ofrez\w*|brind\w*|prest\w*)$/.test(m[1]);
    }
    var PEDIDOS = /^(compr\w*|vend\w*|venta|busc\w*|quier\w*|necesit\w*|hay|tien\w*|ofrec\w*|regal\w*|cambi\w*|dame|consegu\w*|fabric\w*|arm\w*|tienda|se)$/;
    var N_PRECIO = '(\\d+(?:[.,]\\d+)*)';
    var M_PRECIO = '(?:\\s*(?:s\\/\\.?|\\$|soles|sol|dolares|dolar|usd|euros|eur))?';
    var P_PRECIO = '(?:(?:s\\/\\.?|\\$)\\s*)?';
    var RE_ENTRE = new RegExp('\\bentre\\s+' + P_PRECIO + N_PRECIO + M_PRECIO + '\\s+(?:y|a)\\s+' + P_PRECIO + N_PRECIO + M_PRECIO);
    var RE_MAX = new RegExp('\\b(?:menos de|menor a|menos que|hasta|maximo|max|no mas de|por debajo de|a menos de|bajo)\\s+' + P_PRECIO + N_PRECIO + M_PRECIO);
    var RE_MIN = new RegExp('\\b(?:mas de|mayor a|desde|minimo|min|por encima de|a partir de)\\s+' + P_PRECIO + N_PRECIO + M_PRECIO);

    // ---------- red de seguridad (contexto.red === true) ----------
    // Palabras que NUNCA son un nombre de persona (función, verbos de pedido, zona dicha de otra forma...). Si una de ellas sobra, no se busca como nombre.
    // Un nombre conocido (contexto.esNombreConocido) gana siempre: "Pais" o "Barrio" siguen siendo apellidos si algún perfil los tiene.
    var NO_NOMBRE = new RegExp('^(?:' + ['cerca', 'lejos', 'donde', 'dnd', 'vivo', 'vive', 'viven', 'viva', 'vivan', 'estoy', 'aqui', 'alla', 'ahi', 'barrio', 'distrito',
        'zona', 'localidad', 'ciudad', 'pais', 'region', 'vecino', 'vecinos', 'que', 'quien', 'quienes', 'cual', 'cuales', 'como', 'cuando', 'cuanto', 'para', 'por',
        'con', 'sin', 'sobre', 'algo', 'alguien', 'nadie', 'todo', 'todos', 'todas', 'cosa', 'cosas', 'gente', 'persona', 'personas', 'usuario', 'usuarios', 'perfil',
        'perfiles', 'verificado', 'verificados', 'foto', 'fotos', 'reputacion', 'favorito', 'favoritos', 'nuevo', 'nuevos', 'vende', 'vender', 'venden', 'compra',
        'comprar', 'busca', 'buscar', 'busco', 'quiero', 'necesito', 'dime', 'dame', 'muestra', 'muestrame', 'lista', 'listame', 'ver', 'conoces', 'conozco',
        'arregle', 'arregla', 'arreglar', 'repara', 'repare', 'reparar', 'cocine', 'cocina', 'cocinar', 'haga', 'hace', 'hacer', 'barato', 'barata', 'baratos',
        'baratas', 'mejor', 'mejores', 'mi', 'mis', 'kiero', 'ayuda', 'ayudar', 'puede', 'pueda', 'puedan', 'tenga', 'tengan', 'tiene', 'tienen', 'sea', 'sean', 'o', 'u', 'cuidad', 'siudad', 'ciuda', 'localida', 'locaidad', 'usaurio', 'usaurios', 'usuaro', 'usuaros', 'usarios', 'usuraio', 'gnete'].join('|') + ')$');

    // Separa lo que sobró en: nombre (lo que parece nombre), sin (lo que no se entendió) y oferta (palabras de producto sueltas).
    function separarNombre(rest, contexto, vocab, sing) {
        var otros = idiomasDe(contexto);
        var orig = rest.split(' ').filter(Boolean);
        var conoce = typeof contexto.esNombreConocido === 'function' ? function (w) { try { return !!contexto.esNombreConocido(w); } catch (e) { return false; } } : null;
        var nombres = [], sin = [], prod = [], hayConocido = false, hayMayus = false, soloPedido = true;
        orig.forEach(function (w) {
            var n = normalizar(w).replace(/[^\p{L}\p{M}]/gu, '');
            if (!n) { nombres.push(w); return; }
            var mayus0 = /^\p{Lu}/u.test(w);
            if (conoce && conoce(n)) { nombres.push(w); hayConocido = true; return; }
            // palabras de pedido de cualquier idioma (en minúscula)
            // Una palabra con mayúscula nunca se descarta: puede ser un nombre ("Sean", "Ara", "Ma"). Las palabras de pedido se escriben en minúscula.
            if ((NO_NOMBRE.test(n) || (otros && otros.noNombre[n] === true)) && !mayus0) { sin.push(w); return; }
            soloPedido = false; // lo que se agregue a 'sin' desde aquí no es una palabra de pedido
            // chino y japonés no usan espacios: un trozo largo que ningún perfil tiene es una frase, no un nombre
            if (/[\u3040-\u30ff\u3400-\u9fff]/.test(n) && n.length > 6) { sin.push(w); return; }
            if (vocab.indexOf(sing(n)) !== -1) { prod.push(w); return; }
            if (/^\p{Lu}/u.test(w)) hayMayus = true;
            nombres.push(w);
        });
        // 3 palabras o más, todas en minúscula y ninguna es un nombre real: es una frase, no un nombre
        if (conoce && nombres.length >= 3 && !hayConocido && !hayMayus) { sin = sin.concat(nombres); nombres = []; }
        return { nombre: nombres.join(' '), sin: sin.join(' ') || null, oferta: prod.join(' ') || null, soloPedido: soloPedido };
    }

    // Patrones de otros idiomas (interprete-idiomas.js). Se cargan una vez; si el archivo no está, el intérprete sigue solo en español.
    function idiomasDe(contexto) {
        var II = contexto && contexto.idiomas;
        if (!II && typeof InterpreteIdiomas !== 'undefined') II = InterpreteIdiomas;
        if (!II && typeof require === 'function') { try { II = require('./interprete-idiomas.js'); } catch (e) { II = null; } }
        try { return II && II.compilar ? II.compilar() : null; } catch (e2) { return null; }
    }

    // Verbos de oficio ("alguien que arregle celulares"): raíz -> lo que se ofrece si no dicen qué
    var OFICIOS = { arregl: 'arreglos', repar: 'reparaciones', cocin: 'cocina', pint: 'pintura', limpi: 'limpieza', cuid: 'cuidado', ensen: 'clases',
        instal: 'instalaciones', fabric: 'fabricación', disen: 'diseño', traduc: 'traducciones' };

    function interpretar(texto, contexto) {
        contexto = contexto || {};
        var original = String(texto == null ? '' : texto).replace(/\s+/g, ' ').trim().slice(0, MAX_LARGO);
        var ficha = fichaNueva(original);
        ficha.riesgo = evaluarRiesgo(original);
        ficha.bloqueada = ficha.riesgo.nivel === 'alto';
        if (!original) return ficha;

        var nb = normalizar(original);
        var alineado = (nb.length === original.length); // si no, se pierde la mayúscula original pero no se rompe nada
        var mascara = []; for (var i = 0; i < original.length; i++) mascara.push(true); // true = se conserva
        function quitar(ini, fin) { for (var k = ini; k < fin; k++) mascara[k] = false; }
        // texto original de un tramo, sin lo que ya se quitó (así "ropa en Lima" no arrastra el lugar ya sacado)
        function tramoVivo(ini, fin) {
            var r = '';
            for (var k = ini; k < fin; k++) if (mascara[k]) r += alineado ? original[k] : nb[k];
            return r;
        }
        // texto normalizado con lo ya quitado reemplazado por espacios (así las posiciones no se mueven)
        function vivo() { return nb.split('').map(function (ch, k) { return mascara[k] ? ch : ' '; }).join(''); }
        function tomar(re, fn) {
            var v = vivo(); re.lastIndex = 0; var m = re.exec(v);
            if (!m) return false;
            if (fn) fn(m, v); // primero se lee el tramo, después se marca como quitado
            quitar(m.index, m.index + m[0].length);
            return true;
        }

        // 0) @usuario
        tomar(/(?:^|\s)@([a-z0-9_.]{2,30})(?=\s|$)/, function (m) { ficha.usuario = m[1]; });

        // ---- AMPLIAR (contexto.ampliar === true; BITACORA-BUSQUEDA-POR-CAPAS-5.md): más formas de decir lo mismo ----
        if (contexto.ampliar === true) {
            // relleno de arranque: "dime quién es Ana", "conoces a Carlos", "muéstrame el perfil de Lucía", "listame", "kiero ver"
            tomar(/^\s*(?:por favor\s+)?(?:(?:kiero|quiero|quisiera|necesito)\s+ver|dime\s+quien(?:es)?\s+(?:es|son)(?:\s+(?:el|la|los|las))?|conoces\s+a|conoce\s+a|conocen\s+a|muestrame\s+(?:el\s+)?perfil\s+(?:de|del)|ver\s+(?:el\s+)?perfil\s+(?:de|del)|perfil\s+(?:de|del)|list(?:a|ar|ame)|enumera(?:me)?)\s+(?:(?:a|al|de|del)\s+)?(?=\S)/);
            // lo que la página no tiene: se avisa, no se busca como nombre
            tomar(/\b(verificad[oa]s?|con fotos?|sin foto|(?:mejor(?:es)?\s+)?reputacion|(?:mejor(?:es)?|bien)\s+(?:valorad|calificad)[oa]s?|que me siguen|quienes me siguen|mis favorit[oa]s|favorit[oa]s|seguidores)\b/,
                function (m) { ficha.no_disponible = m[1].replace(/\s+/g, ' '); });
            // orden: "los más nuevos", "los últimos registrados", "se unieron esta semana"
            tomar(/\b(?:los\s+|las\s+)?(?:mas\s+nuev[oa]s|ultim[oa]s\s+(?:registrad[oa]s|usuarios?)|recien\s+(?:llegad|registrad|unid)[oa]s|(?:que\s+)?se\s+(?:unieron|registraron|sumaron)(?:\s+(?:esta\s+semana|hoy|ayer|hace\s+poco|recientemente))?)\b/,
                function () { ficha.orden = 'recientes'; });
            // oficios con verbo: "alguien que arregle celulares", "quien repara laptops", "gente que cocine"
            tomar(/\b(?:alguien|quien(?:es)?|personas?|gente)\s+(?:que\s+)?(?:me\s+)?(?:pueda\s+|puedan\s+)?(arregl\w+|repar\w+|cocin\w+|pint\w+|limpi\w+|cuid\w+|ensen\w+|instal\w+|fabric\w+|disen\w+|traduc\w+)(?:\s+(.+))?$/,
                function (m) {
                    var raiz = Object.keys(OFICIOS).filter(function (k) { return m[1].indexOf(k) === 0; })[0];
                    var obj = m[2] || '';
                    if (ficha.hace.indexOf('servicios') === -1) ficha.hace.push('servicios');
                    if (obj && !/^(?:cosas?|algo|todo|lo que sea|varias cosas)$/.test(obj)) {
                        var ini = m.index + m[0].length - obj.length;
                        ficha.oferta = limpiarNombre(tramoVivo(ini, ini + obj.length)) || null;
                    } else if (!obj && raiz) { ficha.oferta = OFICIOS[raiz]; }
                });
        }

        // 0b) "con nombre Juan", "llamado Juan Pérez": el nombre se dice de forma explícita y no se mezcla con lo que se vende
        tomar(/\b(?:con nombre|de nombre|llamad[oa]s?|que se llama[n]?)\s+(?:de\s+)?([a-z]+(?: [a-z]+){0,3})(?=\s+(?:en|que|quien|vend\w*|ofrec\w*|por|con)\b|\s*$)/, function (m) {
            var ini = m.index + m[0].indexOf(m[1]);
            var n = limpiarNombre(tramoVivo(ini, ini + m[1].length));
            ficha.nombre = n || null;
        });

        // 0c) "con inicial J", "iniciales J P", "nombre empieza con M", "que empiece con la letra J": son LETRAS para filtrar, no un nombre (13/11/2026).
        //     Pasan por el camino de las iniciales (una sola letra sola sigue pidiendo una segunda pista, igual que "J").
        tomar(/\b(?:(?:con|de|cuyo|cuya)\s+)?(?:(?:su|el)\s+)?(?:nombre\s+)?(?:(?:empieza|empiezan|empiece|empiecen|comienza|comienzan|comience|comiencen|inicia|inician)\s+(?:con|por)|inicial(?:es)?(?:\s+(?:de|del)\s+(?:su\s+|el\s+)?nombre)?)\s+(?:(?:la|las)\s+(?:letra|letras)\s+)?([a-z](?:\s+(?:y\s+)?[a-z]){0,3})(?=\s|$)/, function (m) {
            var letras = m[1].split(/\s+/).filter(function (x) { return x !== 'y'; });
            if (letras.length) ficha.iniciales = letras;
        });

        // 1) zona
        if (tomar(/\b(a nivel mundial|en todo el mundo|todo el mundo|mundial(es)?|del mundo)\b/)) ficha.zona = 'mundial';
        else if (tomar(/\b(a nivel nacional|nacional(es)?|en mi pais|de mi pais|mi pais)\b/)) ficha.zona = 'pais';
        else if (tomar(/\b(en mi region|de mi region|mi region|regional(es)?)\b/)) ficha.zona = 'regional';
        // 16/11: "ciudad" mal escrita (cuidad, siudad, ciudá) y "localidad" sin la d final también cuentan
        else if (tomar(/\b(a nivel local|(?:de mi|en mi|mi|en la|de la)\s+(?:ciudad|cuidad|siudad|ciuda)|de mi zona|en mi zona|mi zona|mi localidad|mi localida|cerca de mi)\b/)) ficha.zona = 'local';
        // AMPLIAR: "cerca donde vivo", "que viva cerca", "mi barrio", "mis vecinos"... significan la localidad guardada de quien busca
        if (contexto.ampliar === true && !ficha.zona) {
            if (tomar(/\b(?:(?:que\s+)?(?:vivan?|viva|vive|residan?)\s+(?:cerca|por\s+aqui|aqui)|cerca\s+(?:de\s+)?(?:donde|dnd)\s+(?:vivo|estoy|resido|me\s+encuentro)|(?:de|en|por)\s+(?:donde|dnd)\s+(?:vivo|estoy|resido)|(?:donde|dnd)\s+(?:vivo|estoy|resido)|cerca\s+de\s+(?:aqui|mi\s+casa)|por\s+aqui(?:\s+cerca)?|por\s+mi\s+casa|aqui\s+nomas|(?:de|en|por)\s+mi\s+(?:barrio|distrito|vecindario|urbanizacion|sector)|mi\s+(?:barrio|distrito|vecindario|urbanizacion)|mis\s+vecinos|vecinos)\b/)) ficha.zona = 'local';
        }
        // AMPLIAR en otros idiomas (interprete-idiomas.js): "near me", "près de chez moi", "近くで", "рядом со мной"... el mismo significado que en español
        if (contexto.ampliar === true) {
            var ID = idiomasDe(contexto);
            if (ID) {
                // Si ya se entendió algo (zona, orden, lo que vende) el relleno puede comerse el resto de la frase ("i want to see people" + "near me").
                // Si no, nunca se come toda la frase: un nombre como "Ara" no desaparece.
                var claro = function () { return !!(ficha.zona || ficha.orden || ficha.oferta || ficha.no_disponible || ficha.hace.length); };
                var tomarSiQueda = function (re) {
                    var v = vivo(), m = re.exec(v);
                    if (!m || !m[0]) return false;
                    if (!claro() && !(v.slice(0, m.index) + ' ' + v.slice(m.index + m[0].length)).trim()) return false;
                    return tomar(re);
                };
                if (!ficha.zona) ID.local.some(function (re) { if (tomar(re)) { ficha.zona = 'local'; return true; } return false; });
                ID.nuevos.forEach(function (re) { tomar(re, function () { ficha.orden = 'recientes'; }); });
                ID.noExiste.forEach(function (re) { tomar(re, function (m) { if (!ficha.no_disponible) ficha.no_disponible = String(m[1] || m[0]).replace(/\s+/g, ' ').trim(); }); });
                ID.genericos.forEach(function (re) { tomar(re); });
                ID.vende.forEach(function (re) {
                    tomar(re, function (m) {
                        if (ficha.hace.indexOf('vende') === -1) ficha.hace.push('vende');
                        var que = m[1] || '', donde = m[2] || '';
                        if (que && !ficha.oferta) { var a = m.index + m[0].indexOf(que); ficha.oferta = limpiarNombre(tramoVivo(a, a + que.length)).replace(/^(?:des|du|de la|de l['’]|un|une|some|a|an|the|le|la|les|i|gli|dei|delle|os|as|um|uma|uns|umas|einen|eine|ein|een)\s+/i, '') || null; }
                        if (donde && !ficha.lugar) { var b = m.index + m[0].lastIndexOf(donde); ficha.lugar = limpiarNombre(tramoVivo(b, b + donde.length)) || null; }
                    });
                });
                // el relleno va al final porque algunos idiomas lo ponen después ("マリオを近くで探して") y la zona ya salió
                for (var pasada = 0; pasada < 2; pasada++) ID.relleno.forEach(tomarSiQueda);
            }
        }
        // 16/11: "mi localidad o ciudad", "mi ciudad o país", "mi país y ciudad": el segundo lugar no es un nombre. Se queda la zona más amplia.
        if (ficha.zona && ficha.zona !== 'mundial') {
            var ANCHO = { local: 1, regional: 2, pais: 3 };
            var tomado = true;
            while (tomado) {
                tomado = tomar(/\b(?:o|y|e|u)\s+(?:(?:de|en)\s+)?(?:(?:mi|la|tu)\s+)?(ciudad|cuidad|siudad|ciuda|localidad|localida|zona|region|pais)\b/, function (m) {
                    var nivel = /^(region)$/.test(m[1]) ? 'regional' : (m[1] === 'pais' ? 'pais' : 'local');
                    if (ANCHO[nivel] > ANCHO[ficha.zona]) ficha.zona = nivel;
                });
            }
        }

        // 1b) precio. Va antes que "lugar" y "qué vende" para que "menos de 500 soles" no se pegue a lo que se vende.
        //     "caro" suelto NO cuenta (es un nombre: "Caro Pérez"); solo "más caro", "caros", "caras".
        var precio = { min: null, max: null, orden: null, moneda: null, ambiguo: false }, hayPrecio = false;
        tomar(RE_ENTRE, function (m) { precio.min = numero(m[1]); precio.max = numero(m[2]); precio.moneda = monedaDe(m[0]); hayPrecio = true; });
        tomar(RE_MAX, function (m) { precio.max = numero(m[1]); precio.moneda = precio.moneda || monedaDe(m[0]); hayPrecio = true; });
        tomar(RE_MIN, function (m) { precio.min = numero(m[1]); precio.moneda = precio.moneda || monedaDe(m[0]); hayPrecio = true; });
        if (tomar(/\b(mas baratos?|mas baratas?|mas economic[oa]s?|menor precio|baratos?|baratas?|economic[oa]s?)\b/, function () { precio.orden = 'asc'; hayPrecio = true; })) { /* listo */ }
        else tomar(/\b(mas car[oa]s?|mayor precio|car[oa]s)\b/, function () { precio.orden = 'desc'; hayPrecio = true; });
        // "por precio" suelto es ambiguo (¿ordenar? ¿con precio publicado? ¿un rango?). Se ordena del más barato y se marca.
        tomar(/\b(?:por\s+)?precios?\b/, function () { if (!hayPrecio) { precio.orden = 'asc'; precio.ambiguo = true; hayPrecio = true; } });
        if (hayPrecio) ficha.precio = precio;

        // 1c) segunda mano: la página no tiene un campo de condición, así que solo se anota que se pidió (se busca por texto)
        tomar(/\b(?:de\s+)?(?:segunda mano|usad[oa]s?|seminuev[oa]s?)\b/, function () { ficha.condicion = 'usado'; });

        // 2) lugar nombrado, qué vende y otra vez lugar (el orden de la frase puede variar)
        function sacarLugar() {
            var v = vivo();
            var conocidos = LUGARES_CONOCIDOS.slice().sort(function (a, b) { return b.length - a.length; }).join('|');
            var re = new RegExp('\\b(?:en|de)\\s+(' + conocidos + ')\\s*$');
            var m = re.exec(v);
            var esEn = false;
            if (!m) { // "en X" con cualquier X (solo "en", porque "de X" puede ser un apellido: "María de la Cruz")
                m = /\ben\s+(?!mi\b|el\b|la\b|los\b|las\b)([a-z]+(?: [a-z]+){0,2})\s*$/.exec(v);
                esEn = !!m;
            }
            if (!m) return false;
            var ini = m.index, fin = m.index + m[0].length;
            var lugarOriginal = alineado ? original.slice(ini + m[0].indexOf(m[1]), ini + m[0].indexOf(m[1]) + m[1].length) : m[1];
            quitar(ini, fin);
            ficha.lugar = limpiarNombre(lugarOriginal) || m[1];
            return true;
        }
        sacarLugar();
        // "da", "dan", "hace", "tiene" solo cuentan después de "que" ("que da clases"): sin eso, "Dan Smith" sería un verbo
        // Además de vender, se reconocen regalar, cambiar, comprar y servicios; lo de después puede traer más verbos ("o compre o de servicios")
        // 10/11: también "tenga/tengan" y "ofrezca" (subjuntivo: "ofrec-" se vuelve "ofrez-"), los infinitivos "regalar/donar/dar/vender"
        // y "quien me puede regalar ropa" / "que me regale ropa" (el "me puede" no cambia lo que se pide)
        tomar(/\b(?:(?:lo\s+)?(?:que|quien(?:es)?)\s+(?:(?:me\s+)?(?:puede|pueden|pueda|puedan|podria|podrian)\s+|me\s+)?(?:vend\w*|ofrec\w*|ofrez\w*|da|dan|den|dar|hagan|teng\w*|dicta\w*|imparte\w*|hace|hacen|tiene|tienen|regal\w*|don[ae]\w*|cambi\w*|trueque\w*|intercambi\w*|compr\w*|brind\w*|prest\w*)|vend(?:e|en|iendo)|ofrec(?:e|en))(?:\s+(?:de\s+)?(.+))?$/, function (m) {
            var cola = m[1] || '';
            var prefijo = m[0].slice(0, m[0].length - cola.length);
            prefijo.split(/\s+/).forEach(function (w) {
                for (var v = 0; v < VERBOS_HACE.length; v++) { if (VERBOS_HACE[v].re.test(w)) { anotarHace(ficha, VERBOS_HACE[v].tipo); break; } }
            });
            if (cola) {
                var ini = m.index + m[0].length - cola.length;
                ficha.oferta = separarHace(ficha, limpiarNombre(tramoVivo(ini, ini + cola.length)));
                // 14/11: "que vendan servicios" / "vende servicios" pide SERVICIOS, no "venta o servicio" (si dice "servicios o productos", se deja como estaba)
                var pal0 = normalizar(prefijo).trim().split(/\s+/), ult0 = pal0[pal0.length - 1] || '', cola0 = normalizar(cola);
                if (/^vend\w*$/.test(ult0) && /^(?:de\s+)?servicios?(?:\s|$)/.test(cola0) && !/\b(productos?|articulos?|cosas|objetos)\b/.test(cola0) && !sumaOtraCosa(cola0) && ficha.hace.indexOf('servicios') !== -1) {
                    var iv0 = ficha.hace.indexOf('vende'); if (iv0 !== -1) ficha.hace.splice(iv0, 1);
                }
                // "da clases de piano", "hace reparación de laptops": es un servicio y lo que se ofrece es lo que sigue
                if (ficha.oferta) {
                    var sv = /^(?:clases?|talleres?|asesorias?|reparacion(?:es)?|instalacion(?:es)?|mantenimiento|asistencia tecnica)(?:\s+(?:de|en|para)\s+(.+))?$/.exec(normalizar(ficha.oferta));
                    if (sv) {
                        anotarHace(ficha, 'servicios');
                        var pal = ficha.oferta.split(' ').filter(Boolean);
                        ficha.oferta = sv[1] ? (limpiarNombre(pal.slice(pal.length - sv[1].split(' ').length).join(' ')) || null) : null;
                    }
                }
            }
        });
        tomar(/\bvendedor(?:es)?\s+de\s+(.+)$/, function (m) {
            var ini = m.index + m[0].indexOf(m[1]);
            ficha.oferta = limpiarNombre(tramoVivo(ini, ini + m[1].length)) || null;
        });
        if (!ficha.lugar) sacarLugar();
        if (ficha.oferta && !ficha.lugar) { // "ropa en Lima": el lugar quedó pegado a lo que vende
            var mo = /^(.*?)\s+en\s+([a-z]+(?: [a-z]+){0,2})$/.exec(normalizar(ficha.oferta));
            if (mo) { ficha.lugar = limpiarNombre(ficha.oferta.slice(mo[1].length + 4)); ficha.oferta = limpiarNombre(ficha.oferta.slice(0, mo[1].length)) || null; }
        }

        // 3) frases de arranque ("búscame a", "quiero encontrar a", "persona llamada")
        // 10/11: "dame el teléfono de juan" -> se busca a "juan" y se anota que pidió un dato de contacto (la página no los muestra).
        //        Hace falta un verbo de pedido ("dame", "necesito"...) para no confundir "celular de juan" ni "numero de..." con el dato.
        tomar(/^\s*(?:por favor\s+)?(?:(?:quiero|necesito|busco)\s+|(?:me\s+)?(?:das|pasas)\s+|dame\s+|dime\s+|pasame\s+)(?:el|la|su)\s+(telefono|numero|contacto|correo|email|whatsapp|direccion)\s+(?:de|del)\s+(?=\S)/,
            function (m) { ficha.pide_dato = m[1]; });
        // 10/11: "contactar a america", "escribirle a juan", "hablar con juan": solo expresan que quiere comunicarse
        tomar(/^\s*(?:por favor\s+)?(?:(?:quiero|necesito|deseo|puedes|podrias|podria|me gustaria|estoy|ando)\s+)?(?:contact\w*|escribir(?:le)?|escribele|llamar(?:le)?|hablar(?:le)?(?:\s+con)?|comunicarme\s+con|mensaje\s+a)\s+(?:(?:a|al)\s+)?(?=\S)/);
        // 10/11: "busco UN gasfitero" / "necesito UNA laptop" (un/una) pide algo; "busco A Juan" (a/al) pide a una persona.
        //        Se mira antes de quitar la frase de arranque, porque al quitarla se pierde ese artículo.
        var pideProducto = /^\s*(?:por favor\s+)?(?:(?:quiero|necesito|deseo|puedes|podrias|podria|me gustaria|estoy|ando)\s+)?(?:busca(?:r|me|ndo)?|busco|necesito|quiero|deseo|me gustaria|me interesa|encuentra(?:me)?|encontrar|encuentro|consigo|conseguir|comprar|compro)\s+(?:un|una|unos|unas)\s+(?=\S)/.test(vivo());
        tomar(/^\s*(?:por favor\s+)?(?:(?:quiero|necesito|deseo|puedes|podrias|podria|me gustaria|estoy|ando)\s+)?(?:busca(?:r|me|ndo)?|busco|encuentra(?:me)?|encontrar|encuentro|muestrame|mostrar|dame|ver|comprar|conseguir|consigo)\s+(?:(?:a|al|un|una|unos|unas)\s+)?/);
        // "quiero zapatos", "necesito un plomero", "donde consigo zapatos", "tienen zapatos": solo expresan la intención, no son parte del nombre
        tomar(/^\s*(?:por favor\s+)?(?:quiero|necesito|deseo|me gustaria|me interesa)\s+(?:(?:a|al|un|una|unos|unas)\s+)?/);
        tomar(/^\s*(?:donde\s+(?:consigo|encuentro|compro|venden|hay)|tienen|tiene|hay)\s+(?:(?:un|una|unos|unas)\s+)?/);
        // 10/11: "mi vecino juan", "mi amiga ana": quien es para la persona que busca no es parte del nombre
        tomar(/^\s*(?:mi|mis)\s+(?:vecin[oa]s?|amig[oa]s?|conocid[oa]s?|compadre|comadre|primo|prima|hermano|hermana|tio|tia|colega|companer[oa])\s+(?:(?:el|la)\s+)?(?=\S)/);
        if (tomar(/\b(?:usuarios?|personas?|gente|alguien)\s+(?:llamad[oa]s?|de nombre|que se llama[n]?)\b/)) pideProducto = false; // "busco una persona llamada ana": ana es un nombre

        // 4) "nuevo usuario" / "usuarios recientes": se piden los últimos registrados, no a alguien llamado "Nuevo"
        var vNuevos = vivo();
        if (/\b(nuev[oa]s?|recientes?|recien (llegad[oa]s?|registrad[oa]s?)|ultim[oa]s?)\b/.test(vNuevos)) {
            var resto = vNuevos.replace(/\b(nuev[oa]s?|recientes?|recien (llegad[oa]s?|registrad[oa]s?)|ultim[oa]s?)\b/g, ' ').replace(PALABRAS_PERSONA, ' ').replace(/\b(a|de|los|las|el|la|un|una)\b/g, ' ').trim();
            var tienePersona = (new RegExp(PALABRAS_PERSONA.source)).test(vNuevos);
            if (tienePersona && !resto) {
                ficha.orden = 'recientes'; ficha.intencion = 'nuevos'; return ficha;
            }
        }

        // 5) rol ("emprendedores", "vendedores") y palabras genéricas sueltas
        tomar(ROLES, function (m) { ficha.rol = m[0]; });
        tomar(/\b(?:todas?|todos)\s+(?:las|los)\b/); // "todas las personas": no es un nombre (y no lista a nadie)
        tomar(/\b(usuarios?|personas?|gente|alguien)\b/);
        tomar(/\b(quien(?:es)?|cual(?:es)?)\b/); // "quién vende laptops": "quién" no es un nombre

        // 6) lo que queda es el nombre. Solo se quitan palabras de relleno que sobran en los bordes ("a", "de", "que"),
        //    así "Dan Smith", "Rosa Mas" o "Al Pacino" no pierden ninguna palabra.
        var rest = '';
        for (var j = 0; j < original.length; j++) if (mascara[j]) rest += alineado ? original[j] : nb[j];
        var restBruto = limpiarNombre(rest);
        var tokIni = normalizar(restBruto).split(' ').filter(Boolean);
        if (tokIni.length >= 3) tokIni = tokIni.filter(function (t, i) { return !(i > 0 && i < tokIni.length - 1 && 'yoeu'.indexOf(t) !== -1 && t.length === 1); }); // "j y p"
        if (tokIni.length === 1 && tokIni[0].length === 2 && !/[aeiou]/.test(tokIni[0])) tokIni = tokIni[0].split(''); // "jp"
        if (tokIni.length >= 1 && tokIni.length <= 4 && tokIni.every(function (t) { return t.length === 1 && /[a-z]/.test(t); })) {
            ficha.iniciales = tokIni; rest = '';
        }
        rest = limpiarNombre(rest).replace(/^(?:(?:a|que|de|y|con|para|por)\s+)+/i, '').replace(/(?:\s+(?:a|que|de|y|con|para|por))+$/i, '').trim();
        if (/^(?:a|que|de|y|con|para|por)$/i.test(rest)) rest = '';

        // 7) "laptops en Trujillo": si lo que queda son solo nombres de productos, es lo que vende, no un nombre
        function sing(p) { return p.replace(/(?:es|s)$/, ''); } // zapato = zapatos
        var vocab = PRODUCTOS_COMUNES.concat((contexto.palabrasProducto || []).map(normalizar)).map(sing);
        // 10/11: "necesito un gasfitero": con "un/una" lo que sigue es lo que se busca, aunque nadie lo haya publicado todavía
        if (pideProducto && rest && !ficha.oferta && !ficha.nombre && !ficha.iniciales && !ficha.usuario) { ficha.oferta = rest; rest = ''; }
        var palabras = rest ? normalizar(rest).split(' ') : [];
        if (palabras.length && palabras.every(function (p) { return vocab.indexOf(sing(p)) !== -1; })) {
            if (!ficha.oferta) ficha.oferta = rest; rest = '';
        }
        if (contexto.ampliar === true && /^(?:los|las|el|la|un|una|unos|unas)$/i.test(rest)) rest = '';
        // RED DE SEGURIDAD: lo que sobra y no parece nombre no se busca como nombre
        if (contexto.red === true && rest && !ficha.nombre && !ficha.usuario && !ficha.iniciales) {
            var rr = separarNombre(rest, contexto, vocab, sing);
            rest = rr.nombre;
            // Si ya se entendió qué se busca (zona, orden, lo que vende) y lo que sobró son solo palabras de pedido ("list", "of", "moi"), no se avisa de nada
            var claroYa = ficha.zona || ficha.orden || ficha.oferta || ficha.hace.length || ficha.no_disponible;
            if (rr.sin && !(claroYa && !rr.nombre && rr.soloPedido)) ficha.sin_entender = rr.sin;
            if (rr.oferta && !ficha.oferta) ficha.oferta = rr.oferta;
        }
        ficha.nombre = rest || ficha.nombre || null;

        // 8) si el lugar es el país de quien busca, es la zona "país"
        if (ficha.lugar && contexto.pais && normalizar(ficha.lugar) === normalizar(contexto.pais)) { ficha.zona = ficha.zona || 'pais'; ficha.lugar = null; }

        ficha.intencion = (ficha.nombre || ficha.iniciales) ? 'nombre'
            : (ficha.usuario ? 'usuario'
            : ((ficha.oferta || ficha.rol || ficha.zona || ficha.lugar || ficha.hace.length || ficha.precio || ficha.condicion) ? 'filtro' : (ficha.orden === 'recientes' ? 'nuevos' : 'vacia')));
        // Una sola letra sola obliga a dar una segunda pista (evita listar a todos los usuarios)
        if (ficha.iniciales && ficha.iniciales.length === 1 && !ficha.zona && !ficha.lugar && !ficha.oferta && !ficha.rol &&
            !ficha.hace.length && !ficha.precio && !ficha.usuario) ficha.necesita_segunda_pista = true;
        // Un @usuario también pasa por la lista de riesgo (la '@' se confunde con una letra en el texto general)
        if (ficha.usuario) {
            var ru = evaluarRiesgo(ficha.usuario.replace(/[._]+/g, ' '));
            if (ru.nivel && ficha.riesgo.nivel !== 'alto') ficha.riesgo = ru;
            ficha.bloqueada = ficha.riesgo.nivel === 'alto';
        }
        // Decisión del dueño: si la palabra de riesgo está solo en lo que parece un NOMBRE (ej. el apellido "Armas"),
        // el que usa el intérprete puede dejarla pasar: buscar un nombre no ayuda a conseguir nada prohibido. Por defecto
        // sigue bloqueada (modo estricto); con riesgo.soloNombre === true se puede relajar sin tocar este archivo.
        if (ficha.riesgo.nivel) ficha.riesgo.soloNombre = (ficha.intencion === 'nombre' && !ficha.oferta && !ficha.rol);
        // Opt-in (contexto.permitirApellidos === true): un apellido "Armas" después de un nombre ("Carlos Armas") se busca como PERSONA.
        // No es un permiso para buscar armas: solo con intencion 'nombre', sin oferta, sin verbos de pedido ("compro", "busco", "venta")
        // y sin otra palabra de riesgo antes. Quien use esto debe buscar SOLO por nombre y nunca por oferta. Por defecto sigue estricto.
        if (contexto.permitirApellidos === true && ficha.bloqueada && ficha.riesgo.motivo === 'armas' && ficha.riesgo.soloNombre &&
            ficha.nombre && !ficha.hace.length && !ficha.precio) {
            var tk = normalizar(ficha.nombre).split(' ').filter(Boolean), ult = tk[tk.length - 1], antes = tk.slice(0, -1);
            if (tk.length >= 2 && /^armas?$/.test(ult) && evaluarRiesgo(antes.join(' ')).nivel === null &&
                !antes.some(function (t) { return PEDIDOS.test(t); })) {
                ficha.bloqueada = false; ficha.riesgo.permitidoComoApellido = true;
            }
        }
        return ficha;
    }

    // Texto corto para mostrar lo entendido: "Busqué: Juan · tu localidad · vende ropa"
    function describir(ficha) {
        if (!ficha || ficha.bloqueada) return ''; // una búsqueda bloqueada no se repite en pantalla
        var partes = [];
        if (ficha.intencion === 'nuevos') partes.push('personas nuevas');
        if (ficha.usuario) partes.push('@' + ficha.usuario);
        if (ficha.nombre) partes.push(ficha.nombre);
        if (ficha.iniciales) partes.push('iniciales ' + ficha.iniciales.join(' ').toUpperCase());
        if (ficha.rol) partes.push(ficha.rol);
        if (ficha.zona) partes.push({ local: 'tu localidad', regional: 'tu región', pais: 'tu país', mundial: 'todo el mundo' }[ficha.zona]);
        if (ficha.lugar) partes.push('en ' + ficha.lugar);
        var HACE = { vende: 'vende', servicios: 'da servicios', regala: 'regala', cambia: 'cambia' };
        // "vende" solo ya se entiende con "ofrece ropa"; no se repite
        if (ficha.hace && ficha.hace.length && !(ficha.oferta && ficha.hace.length === 1 && ficha.hace[0] === 'vende')) {
            partes.push(ficha.hace.map(function (h) { return HACE[h] || h; }).join(' o '));
        }
        if (ficha.oferta) partes.push('ofrece ' + ficha.oferta);
        if (ficha.condicion) partes.push('de segunda mano');
        if (ficha.precio) {
            var p = ficha.precio, txt = [];
            if (p.min !== null) txt.push('desde ' + p.min);
            if (p.max !== null) txt.push('hasta ' + p.max);
            if (p.orden === 'asc') txt.push('del más barato al más caro');
            if (p.orden === 'desc') txt.push('del más caro al más barato');
            if (txt.length) partes.push('precio: ' + txt.join(', '));
        }
        return partes.length ? 'Busqué: ' + partes.join(' · ') : '';
    }

    // Validación de una ficha que viene de afuera (por ejemplo, de la IA). La IA nunca escribe consultas: solo llena campos.
    // Aquí pasan únicamente los campos conocidos, con valores permitidos y textos cortos y limpios. Lo demás se descarta,
    // y la lista de riesgo se vuelve a aplicar sobre lo que quedó.
    function sanear(externa) {
        var f = fichaNueva('');
        if (!externa || typeof externa !== 'object') return f;
        var txt = function (v, max) { return typeof v === 'string' ? (limpiarNombre(v).slice(0, max) || null) : null; };
        f.nombre = txt(externa.nombre, 60);
        f.lugar = txt(externa.lugar, 40);
        f.oferta = txt(externa.oferta, 60);
        if (typeof externa.usuario === 'string') { var u = normalizar(externa.usuario).replace(/^@/, ''); f.usuario = /^[a-z0-9_.]{2,30}$/.test(u) ? u : null; }
        if (Array.isArray(externa.iniciales)) {
            var ini = externa.iniciales.map(function (x) { return typeof x === 'string' ? normalizar(x) : ''; })
                .filter(function (x) { return /^[a-z]$/.test(x); }).slice(0, 4);
            f.iniciales = ini.length ? ini : null;
        }
        if (['local', 'regional', 'pais', 'mundial'].indexOf(externa.zona) !== -1) f.zona = externa.zona;
        if (typeof externa.rol === 'string' && ROLES.test(normalizar(externa.rol))) f.rol = normalizar(externa.rol).match(ROLES)[0];
        if (externa.orden === 'recientes') f.orden = 'recientes';
        if (externa.condicion === 'usado') f.condicion = 'usado';
        if (Array.isArray(externa.hace)) {
            externa.hace.forEach(function (h) { if (['vende', 'servicios', 'regala', 'cambia'].indexOf(h) !== -1 && f.hace.indexOf(h) === -1) f.hace.push(h); });
        }
        if (externa.precio && typeof externa.precio === 'object') {
            var num = function (n) { return (typeof n === 'number' && isFinite(n) && n >= 0 && n < 1e9) ? n : null; };
            var pr = { min: num(externa.precio.min), max: num(externa.precio.max), orden: null, moneda: null, ambiguo: false };
            if (externa.precio.orden === 'asc' || externa.precio.orden === 'desc') pr.orden = externa.precio.orden;
            if (['PEN', 'USD', 'EUR'].indexOf(externa.precio.moneda) !== -1) pr.moneda = externa.precio.moneda;
            if (pr.min !== null || pr.max !== null || pr.orden) f.precio = pr;
        }
        if (typeof externa.guia_n === 'number' && isFinite(externa.guia_n)) f.guia_n = Math.max(0, Math.min(3, Math.floor(externa.guia_n)));
        f.texto = [f.nombre, f.usuario, f.lugar, f.oferta].filter(Boolean).join(' ');
        f.riesgo = evaluarRiesgo(f.texto);
        if (f.usuario) { var ru = evaluarRiesgo(f.usuario.replace(/[._]+/g, ' ')); if (ru.nivel && f.riesgo.nivel !== 'alto') f.riesgo = ru; }
        f.bloqueada = f.riesgo.nivel === 'alto';
        f.intencion = (f.nombre || f.iniciales) ? 'nombre' : (f.usuario ? 'usuario'
            : ((f.oferta || f.rol || f.zona || f.lugar || f.hace.length || f.precio || f.condicion) ? 'filtro' : (f.orden === 'recientes' ? 'nuevos' : 'vacia')));
        if (f.orden === 'recientes' && f.intencion === 'vacia') f.intencion = 'nuevos';
        // una sola inicial sola no lista a nadie (también por el camino de la IA)
        if (f.iniciales && f.iniciales.length === 1 && !f.zona && !f.lugar && !f.oferta && !f.rol && !f.hace.length && !f.precio && !f.usuario && !f.condicion) f.necesita_segunda_pista = true;
        return f;
    }

    return { interpretar: interpretar, describir: describir, evaluarRiesgo: evaluarRiesgo, sanear: sanear, _textoParaRiesgo: textoParaRiesgo };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = InterpreteBusquedaPersonas;
