// Pruebas del reconocimiento en otros idiomas (BITACORA-BUSQUEDA-POR-CAPAS-6.md). Se ejecutan con:  node pruebas/idiomas-busqueda.test.js
// Para cada uno de los 14 idiomas: pedir un nombre "cerca de mí", "quién vende X en Lima", "los más nuevos", "verificados" y "quién es X".
var I = require('../js/modules/interprete-busqueda-personas.js');
var II = require('../js/modules/interprete-idiomas.js');
var M = require('../js/modules/motor-busqueda-personas.js');
var fallos = 0, total = 0;
function es(desc, real, esperado) {
    total++;
    if (JSON.stringify(real) !== JSON.stringify(esperado)) { fallos++; console.log('FALLO  ' + desc + '\n   esperaba: ' + JSON.stringify(esperado) + '\n   salió:    ' + JSON.stringify(real)); }
}
var CONOCIDOS = ['mario', 'maria', 'marie', 'juan', 'anna', 'jean', 'hans', 'marco', 'smith', 'dupont', 'rossi', 'dan', 'ana'];
var CTX = { ampliar: true, red: true, esNombreConocido: function (w) { return CONOCIDOS.indexOf(w) !== -1; } };
function f(t, c) { return I.interpretar(t, c || CTX); }

// idioma: [cerca de mí -> nombre esperado, vende (oferta), más nuevos, verificados, quién es -> nombre]
var CASOS = {
    en: { cerca: ['find Mario near me', 'Mario'], vende: ['who sells shoes in Lima', 'shoes', 'Lima'], nuevos: 'the newest users', verif: 'verified users', quien: ['show me the profile of Anna Smith', 'Anna Smith'] },
    fr: { cerca: ['trouve Marie près de chez moi', 'Marie'], vende: ['qui vend des chaussures à Lima', 'chaussures', 'Lima'], nuevos: 'les plus récents', verif: 'utilisateurs vérifiés', quien: ['qui est Jean Dupont', 'Jean Dupont'] },
    pt: { cerca: ['procure Maria perto de mim', 'Maria'], vende: ['quem vende sapatos em Lima', 'sapatos', 'Lima'], nuevos: 'os mais novos', verif: 'usuários verificados', quien: ['mostre o perfil de Maria', 'Maria'] },
    de: { cerca: ['Finde Hans in meiner Nähe', 'Hans'], vende: ['wer verkauft Schuhe in Lima', 'Schuhe', 'Lima'], nuevos: 'die neuesten Nutzer', verif: 'verifizierte Nutzer', quien: ['wer ist Hans Müller', 'Hans Müller'] },
    it: { cerca: ['trova Marco vicino a me', 'Marco'], vende: ['chi vende scarpe a Lima', 'scarpe', 'Lima'], nuevos: 'i più nuovi', verif: 'utenti verificati', quien: ['chi è Marco Rossi', 'Marco Rossi'] },
    nl: { cerca: ['zoek Anna in mijn buurt', 'Anna'], vende: ['wie verkoopt schoenen in Lima', 'schoenen', 'Lima'], nuevos: 'de nieuwste gebruikers', verif: 'geverifieerde gebruikers', quien: ['wie is Anna de Vries', 'Anna de Vries'] },
    ru: { cerca: ['найти Марио рядом со мной', 'Марио'], vende: ['кто продает обувь в Лиме', 'обувь', 'Лиме'], nuevos: 'самые новые', verif: 'проверенные пользователи', quien: ['кто такой Иван Петров', 'Иван Петров'] },
    zh: { cerca: ['找我附近的马里奥', '马里奥'], vende: ['谁卖鞋子', '鞋子', null], nuevos: '最新的用户', verif: '已验证的用户', quien: ['谁是马里奥', '马里奥'] },
    ja: { cerca: ['マリオを近くで探して', 'マリオ'], vende: ['誰が靴を売っている', '靴', null], nuevos: '最新のユーザー', verif: '認証済みユーザー', quien: ['マリオを探して', 'マリオ'] },
    ko: { cerca: ['내 근처 마리오 찾아줘', '마리오'], vende: ['신발을 파는 사람', '신발', null], nuevos: '최신 회원', verif: '인증된 사용자', quien: ['마리오 보여줘', '마리오'] },
    ar: { cerca: ['ابحث عن ماريو بالقرب مني', 'ماريو'], vende: ['من يبيع أحذية في ليما', 'أحذية', 'ليما'], nuevos: 'أحدث المستخدمين', verif: 'مستخدمين موثقين', quien: ['من هو ماريو', 'ماريو'] },
    hi: { cerca: ['मेरे पास मारियो को खोजो', 'मारियो'], vende: ['जूते बेचते हैं', 'जूते', null], nuevos: 'सबसे नए उपयोगकर्ता', verif: 'सत्यापित उपयोगकर्ता', quien: ['मारियो दिखाओ', 'मारियो'] },
    bg: { cerca: ['намери Марио близо до мен', 'Марио'], vende: ['кой продава обувки в Лима', 'обувки', 'Лима'], nuevos: 'най-новите потребители', verif: 'потвърдени потребители', quien: ['кой е Марио', 'Марио'] },
    tr: { cerca: ["Mario'yu yakınımda ara", 'Mario'], vende: ['ayakkabı satan kişiler', 'ayakkabı', null], nuevos: 'en yeni kullanıcılar', verif: 'doğrulanmış kullanıcılar', quien: ['Mario bul', 'Mario'] }
};
es('hay 14 idiomas con patrones (español está en el intérprete)', II.IDIOMAS.length, 14);
es('todos los idiomas con casos de prueba', Object.keys(CASOS).sort(), II.IDIOMAS.slice().sort());
Object.keys(CASOS).forEach(function (l) {
    var c = CASOS[l], x;
    x = f(c.cerca[0]);
    es(l + ': cerca de mí -> nombre y zona local', [x.intencion, x.nombre, x.zona, x.sin_entender], ['nombre', c.cerca[1], 'local', null]);
    x = f(c.vende[0]);
    es(l + ': quién vende X -> vende + oferta' + (c.vende[2] ? ' + lugar' : ''), [x.intencion, x.hace.join('+'), x.oferta, x.lugar, x.nombre, x.sin_entender], ['filtro', 'vende', c.vende[1], c.vende[2], null, null]);
    x = f(c.nuevos);
    es(l + ': los más nuevos -> orden recientes, sin nombre', [x.intencion, x.orden, x.nombre, x.sin_entender], ['nuevos', 'recientes', null, null]);
    x = f(c.verif);
    es(l + ': verificados -> la página no lo tiene, no es un nombre', [x.intencion, !!x.no_disponible, x.nombre, x.sin_entender], ['vacia', true, null, null]);
    x = f(c.quien[0]);
    es(l + ': quién es X -> solo el nombre', [x.intencion, x.nombre, x.zona], ['nombre', c.quien[1], null]);
});

// --- apagado: sin ampliar nada cambia ---
es('apagado: "find Mario near me" se queda como antes (todo es nombre)', f('find Mario near me', {}).nombre, 'find Mario near me');
es('apagado: el chino se queda como antes', f('找我附近的马里奥', {}).zona, null);

// --- el idioma de la página no importa: se reconoce lo que la persona escribe ---
es('mezcla: español con una frase en inglés', f('Mario near me').zona, 'local');
es('español sigue igual con todo encendido', [f('Mario cerca de mi').zona, f('quien vende ropa en Lima').lugar, f('los más nuevos').intencion], ['local', 'Lima', 'nuevos']);

// --- falsos positivos: nombres que se parecen a palabras de otro idioma ---
es('nombre "Sara" no pierde letras (turco "ara")', f('Sara').nombre, 'Sara');
es('nombre "Istanbul" no pierde letras (turco "bul")', f('Istanbul').nombre, 'Istanbul');
es('nombre "Ara" solo no desaparece', f('Ara').nombre, 'Ara');
es('"Ma Yun" no pierde "Ma"', f('Ma Yun').nombre, 'Ma Yun');
es('"Rosa Cortez" sigue igual', f('Rosa Cortez').nombre, 'Rosa Cortez');
es('"Ana de la Cruz" sigue igual', f('Ana de la Cruz').nombre, 'Ana de la Cruz');
es('"Dan Smith" sigue igual', f('Dan Smith').nombre, 'Dan Smith');
es('"O\'Brien" sigue igual', f("Sean O'Brien").nombre, "Sean O'Brien");
es('"Mario" solo, con la red encendida', f('Mario').nombre, 'Mario');
es('un nombre largo en japonés que no está en los perfiles se toma como frase', f('マリオさんのお店がある場所を教えてください').nombre, null);
es('un nombre corto en chino que no está en los perfiles se busca como nombre', f('王小明').nombre, '王小明');

// --- los caracteres de cada escritura llegan sanos (antes se rompían) ---
es('japonés: la marca de "ガ" no se pierde', f('ガブリエル').nombre, 'ガブリエル');
es('coreano: no se descompone en letras sueltas', f('김민수').nombre, '김민수');
es('hindi: las vocales se conservan', f('मारियो').nombre, 'मारियो');
es('ruso: "й" y "ё" se conservan', f('Йозеф Фёдоров').nombre, 'Йозеф Фёдоров');
es('turco: "İstanbul" no se rompe', f('Ayşe Yılmaz').nombre, 'Ayşe Yılmaz');

// --- ajustes de la simulación: relleno al final, "anyone selling", turco "-daki", palabras de pedido sueltas ---
es('en: "i want to see people near my house" es zona local sin nombre', [f('i want to see people near my house').zona, f('i want to see people near my house').nombre], ['local', null]);
es('en: "anyone selling laptops" es vende + laptops', [f('anyone selling laptops').hace, f('anyone selling laptops').oferta], [['vende'], 'laptops']);
es('tr: "yakınımdaki insanlar" es zona local', [f('yakınımdaki insanlar').zona, f('yakınımdaki insanlar').nombre], ['local', null]);
es('en: "list of people near me" no avisa de "of"', f('list of people near me').sin_entender, null);
es('fr: "montre moi les membres pres de chez moi" no deja "les" como nombre', [f('montre moi les membres pres de chez moi').nombre, f('montre moi les membres pres de chez moi').sin_entender], [null, null]);
es('es: "o cuidad" sigue avisando (frase vacía)', f('o cuidad').sin_entender, 'o cuidad');

// --- motor completo en otro idioma (datos de ejemplo mínimos) ---
var datos = {
    yo: { id: 'yo', localidad_id: 2, pais: 'Perú' },
    perfiles: [
        { id: 'a', nombres: 'Mario', apellidos: 'Rossi', localidad_id: 2, created_at: '2026-10-01T00:00:00Z' },
        { id: 'b', nombres: 'Marco', apellidos: 'Polo', localidad_id: null, created_at: '2026-10-05T00:00:00Z' },
        { id: 'c', nombres: '马里奥', apellidos: '王', localidad_id: 2, created_at: '2026-10-07T00:00:00Z' }],
    productos: [], localidades: [{ id: 2, pais_id: 1, nombre: 'Callao', region: 'Callao' }], bloqueados: [], bloqueadores: []
};
function mot(t, ctx) { var c = ctx || {}; c.Interprete = I; c.ampliar = true; c.red = true; c.guia = true; return M.buscar(t, datos, c); }
function ids(r) { return r.personas.map(function (p) { return p.id; }).sort(); }
es('motor: "find Mario near me" encuentra a Mario de mi localidad', ids(mot('find Mario near me')), ['a']);
es('motor: "trova Marco vicino a me" no encuentra a Marco (no vive en mi localidad) y no inventa', ids(mot('trova Marco vicino a me')), []);
es('motor: en inglés, frase vacía pregunta en inglés con botones', [mot('show me people', { idioma: 'en' }).guia.paso, /How would you like to see people/.test(mot('show me people', { idioma: 'en' }).mensaje)], ['preguntar', true]);
es('motor: "verified users" avisa en inglés que no existe', /doesn.t exist on the site yet/.test(mot('verified users', { idioma: 'en' }).mensaje), true);
es('motor: "newest users" lista a los últimos registrados', mot('newest users').personas.map(function (p) { return p.id; }), ['c', 'b', 'a']);
es('motor: busca el nombre en chino', ids(mot('找我附近的马里奥')), ['c']);
es('motor: en francés, "verified" sin nada más pregunta en francés', /n.existe pas encore/.test(mot('utilisateurs vérifiés', { idioma: 'fr' }).mensaje), true);

console.log(fallos ? 'HAY ' + fallos + ' FALLOS de ' + total + ' pruebas' : 'TODO BIEN: ' + total + ' de ' + total + ' pruebas');
process.exit(fallos ? 1 : 0);
