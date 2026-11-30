// Verificación directa por palabra clave, aparte de lo que clasifique la IA -- el modelo no
// siempre reconoce esta intención de forma confiable a pesar de la regla en el PROMPT_BASE,
// así que esto sirve de respaldo/corrección para no depender solo de él en este caso puntual.
function detectarIntencionExplorarLocalidad(texto) {
    var t = (texto || '').toLowerCase();
    return /\b(mi zona|la zona|mi localidad|tu zona|tu localidad|mi ciudad|cerca de mi|cerca mio|por categoria|agrupad|agrupalo)\b/.test(
        t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t
    );
}

// Mismo respaldo, para "quiénes somos" / "qué es remarket-db".
function detectarIntencionQuienesSomos(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    return /\b(quienes son|quienes somos|que es remarket|que es esta pagina|que es esta plataforma|de que trata|conoce la plataforma|como funciona (la plataforma|esto|remarket))\b/.test(tNorm);
}

// Inicia el flujo guiado del Libro de Reclamaciones -- se intercepta ANTES de llamarla IA
// (no depende de que el modelo lo reconozca bien, aprendiendo de los casos anteriores).
function detectarIntencionReclamo(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    return /\b(quiero (hacer|poner|presentar) un reclamo|tengo una queja|libro de reclamaciones|quiero reclamar|hacer un reclamo|poner una queja)\b/.test(tNorm);
}

// Inicia el flujo guiado de contacto con el administrador.
function detectarIntencionContactoAdmin(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    return /\b(contactar al administrador|comunicarme con el administrador|hablar con el administrador|escribir al administrador|contactar administrador)\b/.test(tNorm);
}

// Respaldo de ORDEN: si el usuario pide explícitamente ordenar por precio y la IA no lo puso
// en la etiqueta, esto lo detecta igual en JS -- misma idea que detectarIntencionExplorarLocalidad.
function detectarIntencionOrden(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    if (/\b(mas barato|mas economico|precio mas bajo|de menor a mayor precio|del mas barato|bajo precio primero)\b/.test(tNorm)) return 'precio_asc';
    if (/\b(mas caro|precio mas alto|de mayor a menor precio|del mas caro|alto precio primero)\b/.test(tNorm)) return 'precio_desc';
    return null;
}

// Respaldo de UBICACION propia: "mi ciudad", "cerca de mí", etc. -- distinto de extraerLugar(),
// que solo reconoce nombres reales de ciudad/país escritos en el texto.
function detectarIntencionUbicacionPropia(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    return /\b(mi ciudad|mi zona|mi localidad|cerca de mi|cerca mio|donde estoy|junto a mi)\b/.test(tNorm);
}

// La hora se responde directo en JS (no se le manda a la IA) -- es un cálculo simple que el
// navegador puede hacer perfecto por sí solo, con la zona horaria que ya detecta config.js.
function detectarPreguntaHora(texto) {
    var t = (texto || '').toLowerCase();
    var tNorm = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    return /\b(que hora es|dime la hora|que hora tienes|sabes que hora es|hora es en)\b/.test(tNorm);
}
function responderHoraLocal() {
    try {
        var zona = (typeof UbicacionUsuario !== 'undefined' && UbicacionUsuario.zonaHoraria) || Intl.DateTimeFormat().resolvedOptions().timeZone;
        var ahora = new Date();
        var horaTexto = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: zona });
        var lugar = (typeof UbicacionUsuario !== 'undefined' && UbicacionUsuario.ciudad) ? (UbicacionUsuario.ciudad + ', ' + UbicacionUsuario.pais) : zona;
        return 'Son las ' + horaTexto + ' en ' + lugar + '.';
    } catch (e) {
        return 'No pude calcular la hora en este momento.';
    }
}

var BuscadorMotor = {
    catalogo: [],
    JERGA: { 'carro': 'auto', 'carros': 'auto', 'auto': 'auto', 'autos': 'auto', 'vehiculo': 'auto', 'vehiculos': 'auto', 'coche': 'auto', 'coches': 'auto', 'chompa': 'casaca', 'casaca': 'chompa', 'polo': 'camiseta', 'camisa': 'camiseta', 'camiseta': 'camisa', 'blusa': 'camisa', 'playera': 'camiseta', 'remera': 'camiseta', 'zapa': 'zapatilla', 'zapato': 'zapatilla', 'zapatos': 'zapatilla', 'tenis': 'zapatilla', 'celu': 'celular', 'cel': 'celular', 'note': 'laptop', 'lapto': 'laptop', 'compu': 'computadora', 'ordenador': 'computadora', 'tele': 'televisor', 'bici': 'bicicleta', 'carpintero': 'carpinteria', 'chumpi': 'faja', 'aguayo': 'manta', 'poncho': 'poncho', 'chullo': 'gorro', 'lliqlla': 'manta', 'papa': 'papa', 'quinua': 'quinua', 'oca': 'oca', 'alpaca': 'alpaca', 'maskani': 'busco', 'rantini': 'compro', 'rantikuni': 'vendo', 'aljt\'a': 'venta' },
    STOPWORDS: new Set(['de', 'la', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un', 'para', 'con', 'no', 'una', 'su', 'al', 'es', 'que', 'si', 'sin', 'sobre', 'este', 'entre', 'cuando', 'muy', 'ya', 'todo', 'esa', 'esos', 'esto', 'eso', 'esta', 'ser', 'ha', 'cada', 'mas', 'pero', 'otro', 'le', 'o', 'estar', 'tener', 'hay', 'aqui', 'bueno', 'tan', 'cual', 'donde', 'mi', 'tu', 'yo', 'me', 'te', 'nos', 'lo', 'como', 'quien', 'porque', 'segun', 'hasta', 'desde', 'hacia']),
    // BÚSQUEDA INTELIGENTE, FASE 1 (BITACORA-BUSQUEDA-INTELIGENTE-FASES.md): palabras que piden algo en
    // general ("búscame productos", "qué cosas hay") y no nombran ningún artículo. Se quitan antes de buscar;
    // si no queda ninguna palabra específica, es un pedido general y se muestra lo último publicado.
    // Ya normalizadas (sin tildes, en minúsculas). Propuesta inicial en español: se ajusta con el uso.
    GENERICAS: new Set(['busca', 'buscame', 'buscar', 'busco', 'muestrame', 'muestra', 'quiero', 'necesito', 'dame', 'dime', 'tienes', 'tienen', 'encuentra', 'encuentrame', 'producto', 'productos', 'cosa', 'cosas', 'articulo', 'articulos', 'algo', 'anuncio', 'anuncios', 'publicacion', 'publicaciones', 'novedades', 'recientes', 'ultimo', 'ultimos']),
    // Categoría real <- palabras de subcategoría/tipo de producto (ej: "zapato" pertenece a "Ropa").
    // ÚNICA fuente de verdad: antes esta misma lista vivía duplicada dentro de
    // PanelUsuario.sugerirCategoria() (panel-usuario-3.js), solo para sugerir categoría al publicar.
    // Se centraliza aquí para que el buscador también sepa que "zapatos" es un tipo de "Ropa",
    // y panel-usuario-3.js ahora apunta a esta misma lista en vez de tener su propia copia.
    // Palabras de cada categoría, en español e inglés (sin tildes; una forma por palabra, el singular se resuelve solo).
    // Una palabra que no esté aquí no tiene categoría: la persona la elige con el selector al publicar.
    MAPA_CATEGORIAS: {
        'Tecnología': ['celular','iphone','android','laptop','computadora','tablet','audifono','audifonos','tv','televisor','television','consola','playstation','xbox',
            'smartphone','telefono','monitor','teclado','mouse','impresora','camara','auricular','parlante','cargador','smartwatch','proyector','router',
            'phone','computer','headphones','headphone','earbuds','console','keyboard','printer','camera','speaker','charger','projector'],
        'Hogar': ['mueble','sofa','mesa','silla','refrigeradora','cocina','lavadora','microondas','decoracion',
            'cama','colchon','ropero','escritorio','lampara','cortina','alfombra','refrigerador','licuadora','estufa','horno',
            'furniture','couch','table','chair','fridge','refrigerator','kitchen','washer','washing machine','microwave','decor','bed','mattress','wardrobe','desk','lamp','curtain','rug','blender','stove','oven'],
        'Ropa': ['camisa','polo','pantalon','zapato','zapatilla','casaca','vestido','chompa','ropa','correa','cartera','mochila','lentes','lente','reloj','gorra','cinturon','bolso',
            'camiseta','blusa','falda','jean','short','sandalia','bota','abrigo','gafas','sombrero','bufanda',
            'shirt','tshirt','pants','shoes','shoe','sneakers','jacket','dress','sweater','clothes','clothing','belt','bag','backpack','glasses','watch','cap','hat','scarf','boots','jeans','skirt','coat'],
        'Deportes': ['bicicleta','pesas','pesa','balon','pelota','raqueta','patines','gimnasio',
            'futbol','mancuerna','skate','patineta','yoga','casco','guantes',
            'bicycle','bike','ball','racket','skates','gym','dumbbell','weights','skateboard','helmet','gloves'],
        'Vehículos': ['auto','carro','moto','camioneta','vehiculo','placa',
            'scooter','llanta','repuesto','motocicleta','automovil','camion','bus','autobus','neumatico',
            'car','motorcycle','truck','van','vehicle','tire','tires','spare parts'],
        'Agro': ['papa','uva','semilla','fruta','verdura','cosecha','ganado','abono',
            'maiz','arroz','palta','tomate','cebolla','leche','queso','huevo','miel','cafe','mango','platano','limon',
            'potato','grape','seeds','fruit','vegetables','harvest','cattle','fertilizer','corn','rice','avocado','tomato','onion','milk','cheese','egg','honey','coffee','banana','lemon'],
        'Servicios': ['reparacion','gasfitero','electricista','clases','clase','asesoria','instalacion','mantenimiento',
            'curso','idioma','ingles','consultoria','limpieza','delivery','pintura','carpintero','plomero','diseno','traduccion',
            'repair','plumber','electrician','classes','course','consulting','installation','maintenance','cleaning','painting','carpenter','design','translation','tutoring'],
        'Libros': ['libro','novela','texto escolar','cuaderno',
            'revista','comic','enciclopedia','diccionario','biografia','autobiografia',
            'book','novel','notebook','magazine','encyclopedia','dictionary','biography','textbook']
    },
    normalizar: function(t) { return t ? t.toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, '').trim() : ''; },
    // ÚNICA función que decide la categoría a partir de un texto (publicar, buscar y el motor de personas usan esta).
    // Sin tildes, palabra completa (no "auto" dentro de "autor"), singular y plural, y gana la PRIMERA palabra del texto
    // que tenga categoría ("mesa para laptop" -> Hogar; "funda de laptop para mesa" -> Tecnología).
    // Devuelve el nombre de la categoría o null.
    categoriaDeTexto: function(texto) {
        var n = this.normalizar(texto).replace(/\s+/g, ' ');
        if (!n) return null;
        var palabras = n.split(' ');
        var mapa = this.MAPA_CATEGORIAS, self = this;
        var simples = {}, frases = [];
        Object.keys(mapa).forEach(function(cat) {
            mapa[cat].forEach(function(w) {
                var k = self.normalizar(w);
                if (!k) return;
                if (k.indexOf(' ') !== -1) frases.push({ k: k, cat: cat }); else if (!simples[k]) simples[k] = cat;
            });
        });
        for (var i = 0; i < palabras.length; i++) {
            var w = palabras[i];
            if (w.length < 2) continue;
            // frases de varias palabras que empiezan aquí ("texto escolar")
            var resto = ' ' + palabras.slice(i).join(' ') + ' ';
            for (var f = 0; f < frases.length; f++) {
                if (resto.indexOf(' ' + frases[f].k + ' ') === 0) return frases[f].cat;
            }
            var variantes = [w];
            if (w.length > 3 && w.charAt(w.length - 1) === 's') variantes.push(w.slice(0, -1));
            if (w.length > 4 && /es$/.test(w)) variantes.push(w.slice(0, -2));
            for (var v = 0; v < variantes.length; v++) if (simples[variantes[v]]) return simples[variantes[v]];
        }
        return null;
    },
    resolverCategoriaDesdeTexto: function(texto) { return this.categoriaDeTexto(texto); },
    tokenizar: function(texto) { var n = this.normalizar(texto); if (!n) return []; return n.split(' ').filter(function(t) { return t.length > 2 && !this.STOPWORDS.has(t); }.bind(this)).map(function(t) { return this.JERGA[t] || t; }.bind(this)); },
    construirIndice: function(articulos) { this.catalogo = articulos; },
    // Sinónimos completos de un token: antes solo se traducía la palabra de búsqueda a UNA forma
    // fija (ej: "zapatos" -> "zapatilla"), y como el producto seguía diciendo "zapatos" en su
    // título, nunca coincidían. Ahora se arma el grupo completo de sinónimos y se compara contra
    // todos, así "zapatos" encuentra productos que digan "zapatos", "zapatilla" o "tenis".
    obtenerGrupoSinonimos: function(token) {
        var grupo = new Set([token]);
        var canonico = this.JERGA[token];
        if (canonico) grupo.add(canonico);
        var self = this;
        Object.keys(this.JERGA).forEach(function(clave) {
            if (self.JERGA[clave] === token || (canonico && self.JERGA[clave] === canonico)) grupo.add(clave);
        });
        if (canonico) grupo.add(canonico);
        return Array.from(grupo);
    },

    calcularPuntaje: function(art, tokens) {
        var p = 0;
        var t = this.normalizar(art.titulo || ''), c = this.normalizar(art.categoria || ''), d = this.normalizar(art.descripcion || '');
        var self = this;
        tokens.forEach(function(token) {
            var variantes = self.obtenerGrupoSinonimos(token);
            var conPlural = [];
            variantes.forEach(function(v) { conPlural.push(v); if (v.length > 4 && v.endsWith('s')) conPlural.push(v.slice(0, -1)); });
            var coincide = function(campo) { return conPlural.some(function(v) { return campo.includes(v); }); };
            if (coincide(t)) p += 10;
            else if (coincide(c)) p += 5;
            else if (coincide(d)) p += 2;
        });
        return p;
    },

    // Detecta un país o ciudad mencionado en la consulta, comparando contra los que REALMENTE
    // existen en el catálogo (no una lista fija en el código) -- así funciona sin importar qué
    // países o ciudades tengan tus productos. Devuelve el valor tal cual está guardado en la
    // base de datos (para poder comparar después con === sin líos de tildes/mayúsculas), o
    // null si la consulta no menciona ninguno.
    extraerLugar: function(query) {
        var textoNorm = ' ' + this.normalizar(query) + ' ';
        var candidatos = {};
        this.catalogo.forEach(function(art) {
            if (art.pais) candidatos[art.pais] = true;
            if (art.ciudad) candidatos[art.ciudad] = true;
        });
        var self = this, encontrado = null, masLargo = 0;
        Object.keys(candidatos).forEach(function(lugar) {
            var lugarNorm = self.normalizar(lugar);
            // length > masLargo: si el nombre de una ciudad está contenido en el de un país
            // (raro, pero posible), se prefiere la coincidencia más específica (más larga).
            if (lugarNorm.length > 2 && textoNorm.indexOf(' ' + lugarNorm + ' ') !== -1 && lugarNorm.length > masLargo) {
                encontrado = lugar; masLargo = lugarNorm.length;
            }
        });
        return encontrado;
    },

    // Bono de cercanía: solo se aplica como desempate entre productos que YA coincidieron por texto
    // (se suma después, no reemplaza el puntaje de texto). Baja de forma lineal hasta 0 a los 300km.
    bonusCercania: function(art) {
        if (typeof art.distancia_km !== 'number' || isNaN(art.distancia_km)) return 0;
        return Math.max(0, 3 - (art.distancia_km / 100));
    },

    // Detecta un presupuesto explícito en la consulta ("menos de 100", "hasta 50 soles", "máximo 200").
    // Si no encuentra ninguno, retorna null y no se filtra por precio.
    extraerPresupuesto: function(query) {
        var m = this.normalizar(query).match(/(?:menos de|hasta|maximo|por debajo de|bajo)\s*(\d+)/);
        return m ? parseFloat(m[1]) : null;
    },

    // Busca en internet (Serper) y YouTube directamente a través de chat-ia (modo "busqueda_directa").
    // No depende de que la IA "decida" buscar: si el buscador llega hasta aquí es porque ya
    // hacen falta resultados externos. Reemplaza al respaldo anterior que usaba dummyjson.com
    // (catálogo de pruebas ficticio con datos inventados al azar).
    buscarEnInternetYVideo: async function(query) {
        try {
            var res = await fetch(CONFIG.GROQ_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'apikey': MI_API_KEY, 'Authorization': 'Bearer ' + MI_API_KEY },
                body: JSON.stringify({ busqueda_directa: true, query: query, idioma: obtenerIdiomaPreferido() })
            });
            var data = await res.json();
            if (data.sin_cuota_web || data.sin_cuota_videos) {
                console.warn('remarket-db: se agotó la cuota gratuita de búsqueda externa (Serper/YouTube). Revisa Supabase > chat-ia > Logs.');
            }
            return {
                resultados_web: data.resultados_web || null,
                resultados_videos: data.resultados_videos || null
            };
        } catch (e) {
            return { resultados_web: null, resultados_videos: null };
        }
    },

    // Como buscarEnInternetYVideo, pero para cuando el usuario pidió el video directamente
    // (no como respaldo de una búsqueda de producto sin resultados)
    buscarSoloVideo: async function(query) {
        var externo = await this.buscarEnInternetYVideo(query === 'general' ? 'economía circular' : query);
        return externo.resultados_videos || [];
    },

    // Solo resultados web, para cuando el usuario pide explícitamente "buscar en internet"
    buscarSoloWeb: async function(query) {
        var externo = await this.buscarEnInternetYVideo(query === 'general' ? 'economía circular' : query);
        return externo.resultados_web || [];
    },

    // Música: reutiliza la búsqueda de video, agregando "música" a la consulta
    // para que YouTube devuelva canciones/videos musicales en vez de tutoriales u otros videos
    buscarSoloMusica: async function(query) {
        var consulta = (query === 'general' ? 'música' : query + ' música');
        var externo = await this.buscarEnInternetYVideo(consulta);
        return externo.resultados_videos || [];
    },

    // Lista de categorías realmente presentes en el catálogo, con cuántos productos tiene cada una.
    // Matriz para "explorar mi localidad": agrupa el catálogo por categoría, filtrando primero
    // por tu ciudad; si no hay nada ahí, expande a tu país completo (avisando del cambio de nivel).
    obtenerMatrizPorLocalidad: function() {
        var ciudad = (typeof UbicacionUsuario !== 'undefined') ? UbicacionUsuario.ciudad : null;
        var pais = (typeof UbicacionUsuario !== 'undefined') ? UbicacionUsuario.pais : null;
        var base = ciudad ? this.catalogo.filter(function(a) { return a.ciudad === ciudad; }) : [];
        var nivel = 'ciudad', lugar = ciudad;
        if (!base.length && pais) {
            base = this.catalogo.filter(function(a) { return a.pais === pais; });
            nivel = 'pais';
            lugar = pais;
        }
        var porCategoria = {};
        base.forEach(function(art) {
            var cat = (art.categoria || 'Otros').trim();
            if (!porCategoria[cat]) porCategoria[cat] = [];
            porCategoria[cat].push(art);
        });
        var categorias = Object.keys(porCategoria)
            .sort(function(a, b) { return porCategoria[b].length - porCategoria[a].length; })
            .map(function(cat) { return { nombre: cat, productos: porCategoria[cat].slice(0, 6) }; });
        return { categorias: categorias, nivel: nivel, lugar: lugar };
    },

    // Los patrocinados van primero, pero solo DENTRO del nivel geográfico que ya se filtró --
    // nunca saltan por encima de un resultado más cercano de otro nivel, y como máximo 2 por
    // lista, para que no se sienta como que la plataforma se llenó de anuncios.
    ordenarConPatrocinados: function(lista) {
        var patrocinados = lista.filter(function(x) { return x.es_patrocinado; }).sort(function(a, b) { return b._puntaje - a._puntaje; });
        var resto = lista.filter(function(x) { return !x.es_patrocinado; });
        var restoConExtra = resto.concat(patrocinados.slice(2)).sort(function(a, b) { return b._puntaje - a._puntaje; });
        return patrocinados.slice(0, 2).concat(restoConExtra);
    },

    // ---------- Matriz por niveles: categoría × país (mundial) o categoría × ciudad (dentro de un país) ----------
    // Detecta la combinación de categoría + nivel de ubicación que ya viene en la frase, para
    // saltar directo al punto correspondiente en vez de obligar a navegar nivel por nivel.
    detectarIntencionMatriz: function(texto) {
        var self = this;
        var categoriasDisponibles = this.obtenerCategoriasDisponibles().map(function(c) { return c.nombre; });
        var textoNorm = this.normalizar(texto);
        var categoriasEncontradas = categoriasDisponibles.filter(function(cat) { return textoNorm.indexOf(self.normalizar(cat)) !== -1; });
        // Si no mencionó el nombre exacto de la categoría pero sí una subcategoría/tipo de producto
        // (ej: "zapatos" en vez de "Ropa"), se resuelve igual -- pero solo si esa categoría
        // realmente tiene publicaciones en el catálogo, para no armar una matriz vacía.
        var categoriaPorSubcategoria = this.resolverCategoriaDesdeTexto(texto);
        if (categoriaPorSubcategoria && categoriasEncontradas.indexOf(categoriaPorSubcategoria) === -1 && categoriasDisponibles.indexOf(categoriaPorSubcategoria) !== -1) {
            categoriasEncontradas.push(categoriaPorSubcategoria);
        }
        var mencionaMatriz = /\b(matriz|comparar|cruzad[oa]|categorias? por pais|categorias? por ciudad)\b/.test(textoNorm);
        var lugar = this.extraerLugar(texto);

        var nivelLugar = null;
        if (lugar) {
            var esPais = this.catalogo.some(function(a) { return a.pais === lugar; });
            var esCiudad = this.catalogo.some(function(a) { return a.ciudad === lugar; });
            nivelLugar = esCiudad ? 'ciudad' : (esPais ? 'pais' : null);
        }

        if (!categoriasEncontradas.length && !mencionaMatriz) return null;

        if (categoriasEncontradas.length && nivelLugar === 'ciudad') {
            return { tipo: 'directo', categorias: categoriasEncontradas, lugar: lugar };
        }
        if (categoriasEncontradas.length && nivelLugar === 'pais') {
            return { tipo: 'matriz', categorias: categoriasEncontradas, nivel: 'pais', lugar: lugar };
        }
        if (categoriasEncontradas.length) {
            return { tipo: 'matriz', categorias: categoriasEncontradas, nivel: 'mundial', lugar: null };
        }
        return { tipo: 'matriz', categorias: null, nivel: (nivelLugar === 'pais' ? 'pais' : 'mundial'), lugar: (nivelLugar === 'pais' ? lugar : null) };
    },
    // Arma la tabla: filas = categorías, columnas = países (nivel mundial) o ciudades de un país
    // (nivel país). Cada celda es la cantidad de publicaciones reales en ese cruce.
    obtenerMatrizNiveles: function(categoriasFiltro, nivel, lugar) {
        // Los países se comparan y se agrupan con su nombre "oficial" en español ("Peru" = "Perú"), para que
        // un mismo país no salga como dos columnas.
        var canon = function(p) { return (typeof normalizarPaisEs === 'function') ? normalizarPaisEs(p) : p; };
        var lugarCanon = nivel === 'pais' ? canon(lugar) : lugar;
        var base = this.catalogo.filter(function(a) { return nivel === 'pais' ? canon(a.pais) === lugarCanon : true; });
        var columnaKey = nivel === 'pais' ? 'ciudad' : 'pais';
        var matriz = {};
        base.forEach(function(art) {
            var cat = (art.categoria || 'Otros').trim();
            if (categoriasFiltro && categoriasFiltro.indexOf(cat) === -1) return;
            var col = art[columnaKey];
            if (!col) return;
            if (columnaKey === 'pais') col = canon(col);
            if (!matriz[cat]) matriz[cat] = {};
            matriz[cat][col] = (matriz[cat][col] || 0) + 1;
        });
        var columnasSet = {};
        Object.keys(matriz).forEach(function(cat) { Object.keys(matriz[cat]).forEach(function(c) { columnasSet[c] = true; }); });
        return { filas: Object.keys(matriz).sort(), columnas: Object.keys(columnasSet).sort(), datos: matriz, nivel: nivel, lugar: lugarCanon, columnaTipo: columnaKey };
    },

    obtenerCategoriasDisponibles: function() {
        var conteo = {};
        this.catalogo.forEach(function(art) {
            var cat = (art.categoria || '').trim();
            if (!cat) return;
            conteo[cat] = (conteo[cat] || 0) + 1;
        });
        return Object.keys(conteo).sort(function(a, b) { return conteo[b] - conteo[a]; }).map(function(cat) { return { nombre: cat, cantidad: conteo[cat] }; });
    },

    // "Novedades": los productos ya vienen ordenados del más nuevo al más viejo desde Supabase
    // (order by created_at desc en database.js), así que basta con tomar los primeros.
    obtenerRecientes: function(limite) {
        limite = limite || 12;
        return this.catalogo.slice(0, limite).map(function(art) {
            return { usuario_id: art.usuario_id, titulo: art.titulo, categoria: art.categoria, descripcion: art.descripcion, precio: art.precio, modalidad: art.modalidad, pais: art.pais, ciudad: art.ciudad, distancia_km: art.distancia_km, icono: art.icono, imagen_url: art.imagen_url, es_patrocinado: !!art.es_patrocinado, _es_expandido: false, _es_externo: false };
        });
    },

    // Vocabulario de palabras "conocidas" como producto: las categorías y tipos de producto de
    // MAPA_CATEGORIAS, los sinónimos de JERGA y las palabras de títulos/categorías del catálogo.
    _vocabularioConocido: function() {
        var self = this, v = {};
        var agregar = function(texto) {
            var n = self.normalizar(texto);
            if (!n) return;
            n.split(' ').forEach(function(p) { if (p.length > 2) v[p] = true; });
        };
        Object.keys(this.MAPA_CATEGORIAS).forEach(function(cat) { agregar(cat); self.MAPA_CATEGORIAS[cat].forEach(agregar); });
        Object.keys(this.JERGA).forEach(function(k) { agregar(k); agregar(self.JERGA[k]); });
        (this.catalogo || []).forEach(function(art) { agregar(art.titulo); agregar(art.categoria); });
        return v;
    },

    _palabraConocida: function(vocab, t) {
        if (vocab[t] || vocab[t + 's']) return true;
        return t.length > 4 && t.charAt(t.length - 1) === 's' && !!vocab[t.slice(0, -1)];
    },

    // Cuando no hubo ninguna publicación, distingue 3 casos (ver bitácora, sección 4.1):
    //  'sin_resultados' -> alguna palabra se conoce como producto (o no hay palabras): "no hay publicaciones de eso".
    //  'sin_sentido'    -> ninguna se conoce Y la IA marcó entendido:false: "no entendí qué buscas".
    //  'no_escribio'    -> ninguna se conoce pero la IA sí entendió (o no hubo IA): "¿lo escribiste bien?".
    clasificarSinResultados: function(tokens, entendido) {
        if (!tokens || !tokens.length) return 'sin_resultados';
        var vocab = this._vocabularioConocido(), self = this;
        var alguna = tokens.some(function(t) { return self._palabraConocida(vocab, t); });
        if (alguna) return 'sin_resultados';
        return entendido === false ? 'sin_sentido' : 'no_escribio';
    },

    // Aplica el orden final a una lista de resultados ya filtrada. Si el usuario pidió un orden
    // explícito (precio_asc / precio_desc), se respeta tal cual -- no se fuerzan patrocinados
    // arriba, porque el usuario mandó a decir cómo lo quiere ver. Si no pidió orden, se usa el
    // comportamiento de siempre (relevancia + patrocinados intercalados).
    ordenarResultados: function(lista, orden) {
        if (orden === 'precio_asc' || orden === 'precio_desc') {
            var signo = orden === 'precio_asc' ? 1 : -1;
            return lista.slice().sort(function(a, b) {
                var pa = (typeof a.precio === 'number') ? a.precio : Infinity;
                var pb = (typeof b.precio === 'number') ? b.precio : Infinity;
                return signo * (pa - pb);
            });
        }
        return this.ordenarConPatrocinados(lista);
    },

    // opciones = { orden: 'precio_asc'|'precio_desc', ubicacionPropia: true, modalidad: 'venta'|'trueque'|'donacion' }
    // Todas son opcionales -- si no vienen, el comportamiento es idéntico al de antes.
    ejecutarBusquedaHibrida: async function(query, opciones) {
        opciones = opciones || {};
        var self = this;
        var lugar = this.extraerLugar(query);
        var lugarEsPropio = false;
        // Si no mencionó un lugar real por nombre pero pidió su propia ubicación ("mi ciudad",
        // "cerca de mí"), se usa la ciudad/país ya detectado -- esto es un criterio distinto a
        // escribir el nombre de un lugar, así que no se mezcla con la lógica de extraerLugar().
        if (!lugar && opciones.ubicacionPropia && typeof UbicacionUsuario !== 'undefined') {
            lugar = UbicacionUsuario.ciudad || UbicacionUsuario.pais || null;
            lugarEsPropio = !!lugar;
        }
        // El nombre del lugar se saca de la frase para el puntaje de texto -- son dos criterios
        // distintos (qué buscas / dónde), no se debe mezclar "peru" como si fuera parte del producto.
        var queryProducto = (lugar && !lugarEsPropio) ? query.replace(new RegExp(lugar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), ' ') : query;
        var tokens = this.tokenizar(queryProducto).filter(function(tk) { return !self.GENERICAS.has(tk); });
        // Si la consulta menciona una subcategoría/tipo de producto (ej: "zapatos"), se agrega el
        // nombre de su categoría real como token extra -- así también aparecen productos de esa
        // categoría aunque su título no diga la palabra exacta. calcularPuntaje ya da más puntaje
        // a coincidencia de título (10) que de categoría (5), así que los que sí dicen "zapato"
        // en el título siguen apareciendo primero; esto solo agrega los demás de Ropa debajo.
        var categoriaSugerida = this.resolverCategoriaDesdeTexto(queryProducto);
        if (categoriaSugerida) {
            var tokenCategoria = this.normalizar(categoriaSugerida);
            if (tokens.indexOf(tokenCategoria) === -1) tokens = tokens.concat([tokenCategoria]);
        }
        var presupuesto = this.extraerPresupuesto(query);

        // Pedido general ("búscame productos", "qué cosas hay"): no quedó ninguna palabra específica y tampoco
        // hay lugar, orden, modalidad ni presupuesto. Se muestra lo último publicado, sin ir a internet.
        if (!tokens.length && !lugar && !opciones.orden && !opciones.modalidad && presupuesto === null) {
            var recientesGeneral = this.obtenerRecientes(12);
            return { resultados: recientesGeneral, total: this.catalogo.length, coincidencias: recientesGeneral.length, query: query, es_expandido: false, es_hibrido: false, resultados_web: null, resultados_videos: null, tipo: 'general' };
        }

        var mapear = function(art, puntaje) {
            return { usuario_id: art.usuario_id, titulo: art.titulo, categoria: art.categoria, descripcion: art.descripcion, precio: art.precio, modalidad: art.modalidad, pais: art.pais, ciudad: art.ciudad, distancia_km: art.distancia_km, icono: art.icono, imagen_url: art.imagen_url, es_patrocinado: !!art.es_patrocinado, _puntaje: puntaje, _es_expandido: false, _es_externo: false };
        };
        var coincideLugar = function(art) { return !lugar || art.pais === lugar || art.ciudad === lugar; };
        var coincideModalidad = function(art) { return !opciones.modalidad || art.modalidad === opciones.modalidad; };

        var conPuntaje = this.catalogo.map(function(art) {
            // Si solo pidió un lugar sin producto (ej: "muéstrame lo de Perú"), todo cuenta por
            // igual (puntaje 1) y el filtro real lo hace coincideLugar más abajo.
            var puntajeTexto = tokens.length ? self.calcularPuntaje(art, tokens) : 1;
            var puntaje = puntajeTexto > 0 ? puntajeTexto + self.bonusCercania(art) : puntajeTexto;
            return { art: art, puntaje: puntaje };
        }).filter(function(x) {
            if (x.puntaje <= 0) return false;
            if (presupuesto !== null && typeof x.art.precio === 'number' && x.art.precio > presupuesto) return false;
            if (!coincideModalidad(x.art)) return false;
            return true;
        });

        // Criterio real: si pidió un lugar, es obligatorio (AND) -- ya no son puntos extra que
        // un producto de otra categoría podía ganar solo por coincidir en país.
        var resultadosLocales = conPuntaje.filter(function(x) { return coincideLugar(x.art); }).map(function(x) { return mapear(x.art, x.puntaje); });
        resultadosLocales = this.ordenarResultados(resultadosLocales, opciones.orden);

        // Si pidió un lugar específico y ahí no hay nada, pero SÍ hay del producto en otras
        // zonas, se lo decimos con transparencia en vez de saltar directo a internet.
        if (lugar && resultadosLocales.length === 0 && conPuntaje.length > 0) {
            var otrasZonas = conPuntaje.map(function(x) { return mapear(x.art, x.puntaje); });
            otrasZonas = this.ordenarResultados(otrasZonas, opciones.orden);
            return { resultados: otrasZonas, total: this.catalogo.length, coincidencias: otrasZonas.length, query: query, es_expandido: false, es_hibrido: false, resultados_web: null, resultados_videos: null, lugar_sin_resultados: lugar, orden_aplicado: opciones.orden || null };
        }

        // Si el lugar sí filtró algo, esos resultados se muestran tal cual, aunque sean pocos --
        // no tiene sentido mezclarlos con internet solo por ser menos de 3.
        if (resultadosLocales.length >= 3 || (lugar && resultadosLocales.length > 0)) {
            return { resultados: resultadosLocales, total: this.catalogo.length, coincidencias: resultadosLocales.length, query: query, es_expandido: false, es_hibrido: false, resultados_web: null, resultados_videos: null, lugar_aplicado: lugar, lugar_es_propio: lugarEsPropio, orden_aplicado: opciones.orden || null };
        }

        // Con orden u modalidad explícitos, no tiene sentido "completar" con resultados externos
        // de internet -- esos no tienen precio ni modalidad reales para respetar lo que pidió.
        if (opciones.orden || opciones.modalidad) {
            return { resultados: resultadosLocales, total: this.catalogo.length, coincidencias: resultadosLocales.length, query: query, es_expandido: false, es_hibrido: false, resultados_web: null, resultados_videos: null, lugar_aplicado: lugar, lugar_es_propio: lugarEsPropio, orden_aplicado: opciones.orden || null };
        }

        // Antes aquí se completaba SIEMPRE con internet y YouTube (por eso "buscame productos" mostraba videos).
        // Ahora se devuelve solo lo del catálogo, con el tipo de caso, y el internet queda como un botón que la
        // persona pulsa (BuscadorMotor.buscarEnInternetYVideo lo hace cuando lo pide).
        var tipoBusqueda = resultadosLocales.length ? 'pocos' : this.clasificarSinResultados(tokens, opciones.entendido);
        return {
            resultados: resultadosLocales,
            total: this.catalogo.length,
            coincidencias: resultadosLocales.length,
            query: query,
            es_expandido: false,
            es_hibrido: false,
            resultados_web: null,
            resultados_videos: null,
            lugar_aplicado: lugar,
            tipo: tipoBusqueda,
            puede_buscar_internet: true
        };
    }
};

// ============================================
// PASO 6: TRADUCCIÓN DE CONTENIDO DE USUARIOS (título/descripción de productos), bajo demanda y con caché.
// ============================================
// Caché en memoria de la sesión actual: { "idioma_id": { titulo, descripcion } }.
// Vive mientras dure la pestaña abierta -- evita re-traducir lo mismo dos veces en la misma sesión.
var CACHE_TRADUCCION_PRODUCTOS = {};

function obtenerTraduccionCacheada(productoId) {
    if (!productoId) return null;
    var idioma = obtenerIdiomaPreferido();
    if (idioma === 'es') return null;
    return CACHE_TRADUCCION_PRODUCTOS[idioma + '_' + productoId] || null;
}

var TraduccionProductos = {

    // No bloquea el renderizado: la tarjeta ya se mostró en español (renderizarItemResultado),
    // esto traduce en paralelo y, cuando cada producto está listo, actualiza solo esos dos
    // elementos del DOM (por su data-id/data-campo) en vez de recargar toda la lista.
    // Así ni retrasa lo primero que ve la persona, ni provoca un parpadeo de toda la pantalla.
    //
    // Paso 2: en vez de disparar TODOS los productos a la vez (lo que puede agotar la cuota
    // de Groq -- 30 peticiones/minuto en el plan gratuito, compartida con el chat del Asistente),
    // se traducen de a TAMANO_TANDA productos por vez, esperando a que cada tanda termine antes
    // de empezar la siguiente. Tarda un poco más en terminar toda la página, pero no arriesga
    // que la mitad de las traducciones fallen en silencio por rate limit.
    // Era 3 (6 llamadas a la vez: título + descripción de 3 productos), lo que agotaba el límite de
    // tokens por minuto de Groq (error 429) y dejaba productos sin traducir. Con 1 se hacen las
    // llamadas de a una. Ver BITACORA-SESION-LIMITE-GROQ.md.
    TAMANO_TANDA: 1,

    // Quechua y aimara: los productos se quedan en español. La IA gratuita inventa palabras en
    // estos idiomas y, como la traducción se guarda en Supabase, el error quedaría fijo para todos.
    // La interfaz (menú, botones, etiquetas) sí sigue traducida, porque está escrita a mano.
    // Cuando un hablante nativo pueda revisar, se vacía esta lista y se activa.
    IDIOMAS_PRODUCTOS_SOLO_ES: ['qu', 'ay'],

    traducirEnSegundoPlano: async function(lista, idioma) {
        if (idioma === 'es' || !lista || !lista.length) return;
        if (this.IDIOMAS_PRODUCTOS_SOLO_ES.indexOf(idioma) !== -1) return;
        for (var i = 0; i < lista.length; i += this.TAMANO_TANDA) {
            var tanda = lista.slice(i, i + this.TAMANO_TANDA);
            await Promise.all(tanda.map(function(producto) { return TraduccionProductos._traducirUno(producto, idioma); }));
        }
    },

    _traducirUno: async function(producto, idioma) {
        if (!producto || !producto.id) return; // productos externos (dummyjson) no tienen id real, se quedan como están
        var claveCache = idioma + '_' + producto.id;
        if (CACHE_TRADUCCION_PRODUCTOS[claveCache]) return this._aplicarEnDOM(producto.id, CACHE_TRADUCCION_PRODUCTOS[claveCache]);

        // Ya traducido y guardado en Supabase de una vez anterior (por cualquier usuario, no solo el actual)
        if (producto.traducciones && producto.traducciones[idioma]) {
            CACHE_TRADUCCION_PRODUCTOS[claveCache] = producto.traducciones[idioma];
            return this._aplicarEnDOM(producto.id, producto.traducciones[idioma]);
        }

        if (typeof PanelUsuario === 'undefined' || !PanelUsuario.traducirTextoIA) return;
        try {
            var tituloT = await PanelUsuario.traducirTextoIA(producto.titulo, idioma);
            var descT = await PanelUsuario.traducirTextoIA(producto.descripcion, idioma);
            if (!tituloT || !descT) return; // si falla, se queda en español -- mejor eso que un texto roto

            var traduccion = { titulo: tituloT, descripcion: descT };
            CACHE_TRADUCCION_PRODUCTOS[claveCache] = traduccion;
            this._aplicarEnDOM(producto.id, traduccion);
            this._guardarEnSupabase(producto, idioma, traduccion);
        } catch (e) {
            console.warn('remarket-db: no se pudo traducir el producto ' + producto.id + ', se muestra en español.', e);
        }
    },

    // Actualiza en el sitio los dos textos ya visibles en pantalla, si esa tarjeta sigue ahí
    // (la persona pudo haber cambiado de búsqueda mientras la traducción viajaba de ida y vuelta).
    // El propio elemento dice si su texto va cortado o completo (data-truncar), para respetar
    // lo mismo que se mostró en español -- los resultados de búsqueda cortan a 100 caracteres,
    // el catálogo inicial muestra la descripción completa.
    _aplicarEnDOM: function(productoId, traduccion) {
        var elTitulo = document.querySelector('[data-campo="titulo"][data-id="' + productoId + '"]');
        var elDesc = document.querySelector('[data-campo="descripcion"][data-id="' + productoId + '"]');
        if (elTitulo) elTitulo.textContent = traduccion.titulo;
        if (elDesc) {
            var maxChars = elDesc.getAttribute('data-truncar');
            elDesc.textContent = maxChars ? (traduccion.descripcion.substring(0, parseInt(maxChars, 10)) + '...') : traduccion.descripcion;
        }
    },

    // Guarda la traducción en la fila del producto en Supabase, para que la próxima persona
    // que vea este mismo producto en este mismo idioma no vuelva a pagar el costo de traducirlo.
    // Se hace "en silencio" (fire-and-forget) -- si falla, no pasa nada grave: se recalculará la
    // próxima vez, ya que igual quedó servida desde el caché de esta sesión.
    _guardarEnSupabase: async function(producto, idioma, traduccion) {
        try {
            var traduccionesActuales = producto.traducciones || {};
            traduccionesActuales[idioma] = traduccion;
            await supabase.from('productos').update({ traducciones: traduccionesActuales }).eq('id', producto.id);
        } catch (e) {
            console.warn('remarket-db: no se pudo guardar la traducción del producto ' + producto.id + ' en Supabase.', e);
        }
    }
};

if (typeof module !== 'undefined' && module.exports) module.exports = BuscadorMotor;
