// Reconocimiento de la búsqueda de personas en otros idiomas (BITACORA-BUSQUEDA-POR-CAPAS-6.md).
// El español ya está en interprete-busqueda-personas.js. Aquí van, por idioma, las formas de decir:
//   local     "cerca de mí", "in my area", "près de chez moi"  -> zona = la localidad de quien busca
//   nuevos    "los más nuevos", "newest", "最新"                 -> orden por recientes
//   relleno   "find", "who is", "dime quién es"                  -> se quita, no es parte del nombre (al principio o al final de la frase)
//   noExiste  "verified", "with photo", "reputation"             -> lo que la página no tiene: se avisa
//   genericos "users", "用户", "people": significan "personas", no son un nombre
//   vende     "who sells shoes in Lima"                          -> vende + oferta (+ lugar si lo trae)
//   noNombre  palabras de pedido que NUNCA son un nombre         -> la red de seguridad no las busca como nombre
// El texto llega normalizado (minúsculas; en letras latinas sin tildes ni diéresis; las demás escrituras se dejan tal cual).
// Por eso las formas latinas se escriben SIN tildes: "pres de chez moi", "nahe" (de "Nähe"), "mais novos".
// <<  y  >>  son el principio y el fin de una palabra (como \b, pero también para cirílico, árabe, hindi...).
// REVISIÓN NATIVA PENDIENTE: son frases escritas por Claude, no revisadas por hablantes. Sobre todo ar, hi, bg, tr, ko, ja, zh, ru.
var InterpreteIdiomas = (function () {
    'use strict';
    var P = {};

    P.en = {
        genericos: [String.raw`<<(?:users?|members?|people|persons?)>>`],
        local: [String.raw`<<(?:(?:near|close to|around|by) (?:me|where i live|my (?:home|house|place))|nearby|in my (?:area|neighbou?rhood|town|city|district|region)|where i live|my neighbou?rs)>>`],
        nuevos: [String.raw`<<(?:the )?(?:newest|latest|most recent|recently (?:joined|registered)|just joined|new (?:users|members|people))>>`],
        relleno: [String.raw`^\s*(?:please )?(?:(?:i )?(?:want|need|would like) to (?:see|find|meet)|(?:i am |i'm )?(?:looking|searching) for|find(?: me)?|search(?: for)?|show(?: me)?(?: the profile of)?|list|who is|do you know|profile of)(?:\s+|$)(?:(?:the|a|an|user|people|person|someone|anyone)(?: |$))*(?:(?:named|called)(?: |$))?`],
        noExiste: [String.raw`<<(verified|with (?:a )?(?:photos?|pictures?)|(?:best|top)[ -]rated|(?:best )?reputation|my favou?rites|favou?rites|followers|who follow me)>>`],
        vende: [String.raw`<<(?:(?:who|people who|anyone who|someone who|users who) (?:sells?|offers?)|(?:anyone|someone|people|users|members) (?:selling|offering)|who(?:'s| is) (?:selling|offering))\s+(.+?)(?:\s+(?:in|at)\s+(.+))?$`],
        noNombre: 'find search show list who whose sells sell selling offers near nearby close around by people person someone anyone user users the a an with that live lives living where my me in at of for to and area please looking look want need see best newest latest'
    };

    P.fr = {
        genericos: [String.raw`<<(?:utilisateurs?|membres?|personnes?|gens)>>`],
        local: [String.raw`<<(?:pres de (?:chez moi|moi|ma maison|ma zone|ma ville)|a proximite|dans (?:mon|ma) (?:quartier|coin|zone|ville|region)|autour de moi|la ou j['’]?habite|pres d['’]?ici|mes voisins)>>`],
        nuevos: [String.raw`<<(?:les )?(?:plus (?:recents?|recentes?|nouveaux|nouvelles)|derniers? (?:inscrits?|arrives?|membres?)|nouveaux (?:utilisateurs|membres|inscrits)|recemment inscrits?)>>`],
        relleno: [String.raw`^\s*(?:s['’]?il (?:vous|te) plait )?(?:(?:je )?(?:veux|voudrais|cherche)(?: (?:voir|trouver))?|trouve(?:z|r)?(?:-moi)?|cherche(?:z|r)?|montre(?:z)?(?:-moi)?|liste(?:z|r)?|qui est|tu connais|vous connaissez|connais(?:-tu)?|profil de)\s+(?:(?:le|la|les|un|une|des|a|de|d['’]|l['’])\s*)?(?:personnes? (?:nommee?s?|appelee?s?) |quelqu['’]un (?:nomme|appele) )?`],
        noExiste: [String.raw`<<(verifiee?s?|verifies|avec (?:une )?photos?|reputation|mieux notes?|mes favoris|favoris|abonnes|followers)>>`],
        vende: [String.raw`<<(?:qui|personnes? qui|ceux qui|celles qui|quelqu['’]un qui) (?:vend(?:ent)?|propose(?:nt)?|offre(?:nt)?)\s+(.+?)(?:\s+(?:a|au|aux|dans|en)\s+(.+))?$`],
        noNombre: 'les des trouve trouver trouvez cherche chercher cherchez montre montrer montrez liste lister qui pres proche autour moi mon ma mes chez dans avec sans pour une un quartier habite habitent vend vendent personne personnes quelqu utilisateurs utilisateur voir veux voudrais'
    };

    P.pt = {
        genericos: [String.raw`<<(?:usuarios?|membros?|pessoas?)>>`],
        local: [String.raw`<<(?:perto de (?:mim|casa|aqui)|pertinho|proximo a mim|na minha (?:regiao|area|cidade|localidade|zona)|no meu (?:bairro|distrito)|onde (?:eu )?moro|ao redor de mim|meus vizinhos|vizinhos)>>`],
        nuevos: [String.raw`<<(?:os |as )?(?:mais (?:novos|novas|recentes)|ultimos (?:cadastrados|registrados|usuarios|membros)|recem (?:cadastrados|registrados|chegados)|novos usuarios)>>`],
        relleno: [String.raw`^\s*(?:por favor )?(?:(?:eu )?(?:quero|queria|preciso|gostaria)(?: de)? (?:ver|encontrar|achar)|encontr(?:a|e|ar)|busc(?:a|ar|e)|procur(?:a|ar|e)|mostr(?:a|e|ar)(?:-me)?|list(?:a|ar|e)|quem e|voce conhece|conhece|perfil d[eo]a?)\s+(?:(?:o|a|os|as|um|uma|de|do|da)\s+)?(?:pessoas? chamad[oa]s? |alguem chamad[oa] )?`],
        noExiste: [String.raw`<<(verificad[oa]s?|com fotos?|reputacao|melhor(?:es)? avaliad[oa]s?|meus favoritos|favoritos|seguidores)>>`],
        vende: [String.raw`<<(?:quem|pessoas que|alguem que|quem e que) (?:vende(?:m)?|oferece(?:m)?)\s+(.+?)(?:\s+(?:em|no|na|nos|nas)\s+(.+))?$`],
        noNombre: 'encontrar encontra encontre buscar busca busque procurar procura procure mostrar mostra mostre listar lista quem perto mim minha meu meus minhas bairro onde moro moram com sem para pessoas pessoa alguem usuarios usuario vende vendem ver quero preciso gostaria'
    };

    P.de = {
        genericos: [String.raw`<<(?:nutzer|benutzer|mitglieder|leute|personen)>>`],
        local: [String.raw`<<(?:in meiner (?:n(?:ae|a)he|umgebung|gegend|stadt|region)|in der n(?:ae|a)he|(?:bei|nahe) mir|in meinem (?:viertel|bezirk|ort|stadtteil)|wo ich wohne|meine nachbarn|nachbarn)>>`],
        nuevos: [String.raw`<<(?:die )?(?:neuesten|aktuellsten|zuletzt (?:registrierten|beigetretenen)|neue (?:nutzer|benutzer|mitglieder)|neu registrierte\w*)>>`],
        relleno: [String.raw`^\s*(?:bitte )?(?:ich (?:m(?:oe|o)chte|will|suche|brauche)(?: gerne| mal)?(?: (?:sehen|finden))?|finde|finden|suche|suchen|zeige(?: mir)?|zeig(?: mir)?|liste|wer ist|kennst du|kennen sie|profil von)\s+(?:(?:den|die|das|einen|eine|von)\s+)?(?:personen? (?:namens|genannt) |jemanden (?:namens|genannt) )?`],
        noExiste: [String.raw`<<(verifiziert\w*|mit (?:einem )?fotos?|bewertung|reputation|beste bewertet\w*|meine favoriten|favoriten|follower|abonnenten)>>`],
        vende: [String.raw`<<(?:wer|personen,? die|leute,? die|jemand,? der|jemand,? die) (?:verkauft|verkaufen|bietet|bieten|anbietet|anbieten)\s+(.+?)(?:\s+in\s+(.+))?$`],
        noNombre: 'finde finden suche suchen zeige zeig liste wer wo in der nahe naehe meiner meinem mir ich mit ohne fur fuer die das ein eine jemand jemanden personen person nutzer benutzer verkauft verkaufen wohne wohnen sehen mochte moechte gerne'
    };

    P.it = {
        genericos: [String.raw`<<(?:utenti|utente|membri|persone)>>`],
        local: [String.raw`<<(?:vicino a (?:me|casa|dove abito)|qui vicino|nella mia (?:zona|citta|regione|localita)|nel mio (?:quartiere|distretto)|dove abito|intorno a me|i miei vicini|vicini)>>`],
        nuevos: [String.raw`<<(?:i |le )?(?:piu (?:nuovi|nuove|recenti)|ultimi (?:iscritti|registrati|utenti|arrivati)|nuovi utenti|iscritti di recente)>>`],
        relleno: [String.raw`^\s*(?:per favore )?(?:(?:voglio|vorrei|ho bisogno di) (?:vedere|trovare)|trova(?:re)?(?:mi)?|cerca(?:re)?(?:mi)?|mostra(?:mi)?|elenca(?:mi)?|chi e|conosci|conosce|profilo di)\s+(?:(?:il|lo|la|le|i|gli|un|una|di|a|l['’])\s*)?(?:persone? (?:chiamat[oa]|di nome) |qualcuno (?:chiamato|di nome) )?`],
        noExiste: [String.raw`<<(verificat\w*|con foto|reputazione|meglio valutat\w*|miei preferiti|preferiti|follower|seguaci)>>`],
        vende: [String.raw`<<(?:chi|persone che|qualcuno che) (?:vende|vendono|offre|offrono)\s+(.+?)(?:\s+(?:a|in|nel|nella)\s+(.+))?$`],
        noNombre: 'trova trovare trovami cerca cercare cercami mostra mostrami elenca chi vicino vicini mia mio miei zona quartiere abito con senza per persone persona qualcuno utenti utente vende vendono vedere voglio vorrei'
    };

    P.nl = {
        genericos: [String.raw`<<(?:gebruikers?|leden|mensen|personen)>>`],
        local: [String.raw`<<(?:in (?:mijn|de) (?:buurt|omgeving|regio|stad|wijk)|dichtbij(?: mij)?|bij mij in de buurt|waar ik woon|mijn buren|buren)>>`],
        nuevos: [String.raw`<<(?:de )?(?:nieuwste|laatst (?:geregistreerde|aangemelde)|recent (?:geregistreerde|aangemelde)|nieuwe (?:gebruikers|leden))>>`],
        relleno: [String.raw`^\s*(?:alsjeblieft )?(?:ik (?:wil|zoek|heb)(?: graag)?(?: (?:zien|vinden))?|vind|zoek(?: naar)?|toon(?: mij)?|laat (?:mij )?zien|lijst|wie is|ken je|profiel van)\s+(?:(?:de|het|een|van)\s+)?(?:personen? (?:genaamd|met de naam) |iemand (?:genaamd|met de naam) )?`],
        noExiste: [String.raw`<<(geverifieerd\w*|met foto'?s?|reputatie|best beoordeeld\w*|mijn favorieten|favorieten|volgers)>>`],
        vende: [String.raw`<<(?:wie|mensen die|iemand die) (?:verkoopt|verkopen|biedt|bieden|aanbiedt|aanbieden)\s+(.+?)(?:\s+(?:in|te)\s+(.+))?$`],
        noNombre: 'vind zoek toon laat zien lijst wie het een bij mij mijn buurt omgeving dichtbij waar woon met zonder voor personen persoon iemand gebruikers gebruiker verkoopt verkopen wil heb naar graag'
    };

    P.ru = {
        genericos: [String.raw`<<(?:пользовател[\p{L}]*|люди|людей|участник[\p{L}]*)>>`],
        local: [String.raw`<<(?:рядом(?: со мной)?|поблизости|недалеко от меня|возле меня|около меня|в мо[её]м (?:районе|городе|регионе|квартале|округе)|где я живу|мои соседи|соседи)>>`],
        nuevos: [String.raw`<<(?:самые )?(?:новые|новички|последние (?:зарегистрированные|пользователи)|недавно (?:зарегистрировавшиеся|присоединившиеся))>>`],
        relleno: [String.raw`^\s*(?:пожалуйста )?(?:(?:я )?(?:хочу|ищу)(?: (?:увидеть|найти))?|найди(?:те)?|найти|покажи(?:те)?|список|кто такой|кто такая|ты знаешь|вы знаете|знаешь|профиль)\s+(?:(?:человека|людей|пользователя) (?:по имени |с именем )?)?`],
        noExiste: [String.raw`<<(проверенн\p{L}*|верифицированн\p{L}*|с фото|репутаци\p{L}*|лучш\p{L}* оценк\p{L}*|избранн\p{L}*|подписчик\p{L}*)>>`],
        vende: [String.raw`<<(?:кто|люди,? которые|кто-нибудь,? кто) (?:продает|продаёт|продают|предлагает|предлагают)\s+(.+?)(?:\s+в\s+(.+))?$`],
        noNombre: 'найти найди найдите покажи покажите список кто рядом поблизости недалеко возле около меня мной мои мой моем моём районе городе где живу живут с без для люди человек ктото пользователи пользователь продает продаёт продают хочу ищу нужно'
    };

    // Chino y japonés no usan espacios: se reconocen por trozos
    P.zh = {
        genericos: [String.raw`的?(?:用户|用戶|会员|會員)`],
        local: [String.raw`(?:我家|我)?附近的?|离我近的?|在我所在(?:的)?(?:地区|城市|区域|社区)的?|我住的地方|我的邻居|邻居`],
        nuevos: [String.raw`最新(?:的)?(?:用户|会员|注册)?|最近(?:注册|加入)(?:的)?(?:用户|人)?|新用户|新会员`],
        relleno: [String.raw`^\s*(?:请)?(?:我想(?:看|找|查看)|帮我(?:找|查找|搜索)?|找一下|查找|搜索|显示|列出|谁是|你认识|查看|找)(?:一下)?(?:名叫|叫做|叫)?`],
        noExiste: [String.raw`(已验证|认证|有照片|带照片|声誉|信誉|评分最高|我的收藏|收藏|粉丝)`],
        vende: [String.raw`谁(?:在)?(?:卖|出售|销售|提供)(.+)$`],
        noNombre: ''
    };

    P.ja = {
        genericos: [String.raw`の?(?:ユーザー|メンバー)`],
        local: [String.raw`私の近く(?:の|で|に)?|近くの?(?:で|に)?|近所の?|ご近所|私の(?:地域|町|街|地区)の?|住んでいる(?:場所|ところ)|私の隣人`],
        nuevos: [String.raw`最新の?|新しい(?:ユーザー|メンバー|人)|最近(?:登録|参加)した(?:人|ユーザー)?|新規(?:ユーザー|メンバー)`],
        relleno: [String.raw`(?:を|は|が)?(?:探して(?:ください|います)?|探す|探したい|さがして|見せて(?:ください)?|見たい|表示して|検索して|検索|教えて(?:ください)?|ください|お願いします)+\s*$`, String.raw`^\s*(?:誰が|誰か|だれか)`, String.raw`(?:を|は|が)\s*$`],
        noExiste: [String.raw`(認証済み|検証済み|写真付き|写真あり|評判|評価の高い|お気に入り|フォロワー)`],
        vende: [String.raw`誰が(.+?)を(?:売って|販売して)(?:いる|います)`, String.raw`(.+?)を(?:売って|販売して)(?:いる|います)(?:人|の)?`],
        noNombre: ''
    };

    P.ko = {
        genericos: [String.raw`<<(?:회원|사용자|사람들?)>>`],
        local: [String.raw`<<내 ?근처(?:에|의)?>>|<<근처(?:에|의)?>>|<<가까운>>|<<우리 ?동네(?:에|의)?>>|<<내 ?(?:지역|동네|주변|도시)(?:에|의)?>>|<<내가 ?사는 ?(?:곳|지역)>>|<<이웃>>`],
        nuevos: [String.raw`<<가장 ?(?:최근|새로운)>>|<<최신>>|<<최근 ?(?:가입한|등록한)>>|<<(?:신규|새) ?(?:회원|사용자)>>`],
        relleno: [String.raw`(?:을|를|은|는|이|가)? ?(?:찾아 ?줘|찾아 ?주세요|보여 ?줘|보여 ?주세요|검색해 ?줘|알려 ?줘|찾고 ?있어요|찾고 ?싶어요|보고 ?싶어요)\s*$`, String.raw`^\s*(?:누구|나는)`],
        noExiste: [String.raw`(인증된|검증된|사진 ?있는|평판|평점 ?높은|즐겨찾기|팔로워)`],
        vende: [String.raw`(.+?)(?:을|를)? ?(?:파는|판매하는)(?: ?(?:사람|분|사용자))?`],
        noNombre: '근처 근처에 근처의 내 가까운 동네 지역 주변 사람 사람들 사용자 회원 누구 파는 판매하는'
    };

    P.ar = {
        genericos: [String.raw`<<(?:ال)?(?:مستخدمين|مستخدمون|أشخاص|اشخاص|الأعضاء|الاعضاء|أعضاء)>>`],
        local: [String.raw`<<(?:بالقرب مني|قريب(?:ا|ًا)? مني|بجواري|في (?:منطقتي|مدينتي|حيي|محيطي)|حيث [أا]سكن|جيراني|جيران)>>`],
        nuevos: [String.raw`<<(?:ال)?(?:[أا]حدث|جدد|الجدد)>>|<<(?:المستخدمين|الأعضاء|الاعضاء) الجدد>>|<<[آا]خر (?:المسجلين|المستخدمين|الأعضاء|الاعضاء)>>`],
        relleno: [String.raw`^\s*(?:من فضلك )?(?:(?:[أا]ريد|[أا]بحث|ابحث)(?: لي)?(?: عن)?|اعرض(?: لي)?|[أا]رني|من (?:هو|هي)|هل تعرف)\s+`],
        noExiste: [String.raw`<<(موثق\p{L}*|مع صورة|بصورة|سمعة|الأعلى تقييما|مفضلتي|المفضلة|متابعين)>>`],
        vende: [String.raw`<<(?:من|الذين|أشخاص|اشخاص) (?:يبيع|يبيعون|يقدم|يقدمون)\s+(.+?)(?:\s+في\s+(.+))?$`],
        noNombre: 'ابحث أبحث ابحث عن بالقرب مني قريب منطقتي مدينتي أشخاص اشخاص شخص مستخدمين من هو هي يبيع يبيعون أريد اريد'
    };

    P.hi = {
        genericos: [String.raw`<<(?:उपयोगकर्ता|सदस्य|लोग)>>`],
        local: [String.raw`<<(?:मेरे (?:पास|आस[ -]?पास)|मेरे (?:क्षेत्र|इलाके|शहर) में|पास में|नज़दीक|नजदीक|मेरे पड़ोसी|जहाँ मैं रहता|जहां मैं रहता|जहाँ मैं रहती|जहां मैं रहती)>>`],
        nuevos: [String.raw`<<(?:सबसे नए|नवीनतम|हाल ही में (?:जुड़े|पंजीकृत)|नए (?:उपयोगकर्ता|सदस्य))>>`],
        relleno: [String.raw`(?:को )?(?:खोजो|खोजें|खोजिए|ढूंढो|ढूंढें|दिखाओ|दिखाएं|दिखाइए|देखना चाहता हूं|देखना है)\s*$`, String.raw`^\s*(?:कृपया |मुझे |कौन है )+`],
        noExiste: [String.raw`<<(सत्यापित|फोटो वाले|प्रतिष्ठा|रेटिंग|पसंदीदा|फॉलोअर्स)>>`],
        vende: [String.raw`<<(?:जो )?(.+?) (?:बेचता|बेचती|बेचते) (?:हैं|है)`],
        noNombre: 'मेरे पास आसपास में कौन है खोजो खोजें ढूंढो दिखाओ लोग व्यक्ति उपयोगकर्ता बेचता बेचते बेचती'
    };

    P.bg = {
        genericos: [String.raw`<<(?:потребители|потребител|членове|хора)>>`],
        local: [String.raw`<<(?:наблизо|близо до мен|около мен|в моя (?:район|град|квартал|регион)|където живея|моите съседи|съседи)>>`],
        nuevos: [String.raw`<<най-нов[\p{L}]*(?: (?:потребители|членове))?>>|<<(?:последно|наскоро) регистрирани>>`],
        relleno: [String.raw`^\s*(?:моля )?(?:искам да (?:видя|намеря)|намери|търси|покажи|списък|кой е|коя е|познаваш|профил на)\s+(?:(?:човека|хората|потребителя) (?:на име )?)?`],
        noExiste: [String.raw`<<(потвърден\p{L}*|верифициран\p{L}*|със снимка|репутация|най-добре оценен\p{L}*|любими|последователи)>>`],
        vende: [String.raw`<<(?:кой|хора които|някой който) (?:продава|продават|предлага|предлагат)\s+(.+?)(?:\s+(?:в|във)\s+(.+))?$`],
        noNombre: 'намери търси покажи списък кой коя близо наблизо около мен моя район град където живея с без за хора човек потребители потребител продава продават искам'
    };

    P.tr = {
        genericos: [String.raw`<<(?:kullan[ıi]c[ıi]lar|kisiler|insanlar|uyeler)>>`],
        local: [String.raw`<<(?:yak[ıi]n[ıi]mdaki|yak[ıi]n[ıi]mda|yak[ıi]nda|bana yak[ıi]n|civar[ıi]mda|benim (?:bolgemde|mahallemde|sehrimde)|yasad[ıi]g[ıi]m yerde|komsular[ıi]m)>>`],
        nuevos: [String.raw`<<(?:en yeni(?:ler)?|son kay[ıi]t olan(?:lar)?|yeni (?:kullan[ıi]c[ıi]lar|uyeler))>>`],
        relleno: [String.raw`<<(?:ara|ar[ıi]yorum|bul|goster|listele|gormek istiyorum)>>\s*$`, String.raw`(?<=\p{L})['’](?:yu|yi|yı|yü|nu|nı|ni|nü)(?![\p{L}])`, String.raw`^\s*(?:kim)\s+`],
        noExiste: [String.raw`<<(dogrulanm[ıi]s|fotografl[ıi]|itibar|en iyi puan\p{L}*|favorilerim|takipci\p{L}*)>>`],
        vende: [String.raw`<<(?:kim )?(.+?) sat(?:an|anlar)(?: (?:kisiler|kişiler|insanlar|kullanıcılar|kullanicilar))?>>`],
        noNombre: 'ara bul goster listele kim yakınımda yakinimda yakında yakinda bana yakın yakin civarımda benim bolgemde mahallemde sehrimde kisiler insanlar kullanıcılar kullanicilar satan satanlar'
    };

    // Convierte "<<" y ">>" en límites de palabra que sirven también para cirílico, árabe, hindi y demás
    function R(src) {
        return new RegExp(src.replace(/<</g, '(?<![\\p{L}\\p{M}\\p{N}])').replace(/>>/g, '(?![\\p{L}\\p{M}\\p{N}])'), 'u');
    }
    var compilado = null;
    function compilar() {
        if (compilado) return compilado;
        var c = { local: [], nuevos: [], relleno: [], noExiste: [], vende: [], genericos: [], noNombre: {} };
        Object.keys(P).forEach(function (idioma) {
            ['local', 'nuevos', 'relleno', 'noExiste', 'vende', 'genericos'].forEach(function (k) {
                (P[idioma][k] || []).forEach(function (src) { try { c[k].push(R(src)); } catch (e) { /* un patrón mal escrito no debe romper los demás */ } });
            });
            String(P[idioma].noNombre || '').split(' ').forEach(function (w) { if (w) c.noNombre[w] = true; });
        });
        compilado = c;
        return c;
    }

    var api = { PATRONES: P, compilar: compilar, IDIOMAS: Object.keys(P) };
    return api;
})();

if (typeof module !== 'undefined' && module.exports) module.exports = InterpreteIdiomas;
