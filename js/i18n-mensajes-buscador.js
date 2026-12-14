// Textos del buscador y de la lista de Mensajes del panel (BITACORA-MENSAJES-PARCHE-BUSCADOR.md), en los idiomas de la página.
// {x} se reemplaza con lo que escribió la persona; quien dibuja el texto debe escaparlo (la página usa escHtml).
// quechua (qu) y aimara (ay) usan el español, igual que i18n-guia-busqueda.js. REVISIÓN NATIVA PENDIENTE: ar, hi, bg, tr, ko, ja, zh, ru (y conviene revisar el resto).
// "dia" es la letra de la unidad de días en "3 d" (la hora "h" y los minutos "min" se dejan como están).
var I18N_MENSAJES_BUSCADOR = {
    es: { buscarEnMensajes: 'Buscar en mensajes', todos: 'Todos', noLeidos: 'No leídos', sinMensajes: 'Sin mensajes aún', tu: 'Tú: ', sinFiltro: 'No hay chats con ese filtro.',
        otrasPersonas: 'Otras personas', verMas: 'Ver más en Buscar Personas', noEncontre: 'No encontré chats ni personas con «{x}».', buscarComo: 'Buscar «{x}» en Buscar Personas',
        sinChatsCon: 'No tienes chats con «{x}». Estas personas sí están en la página.', ahora: 'ahora', ayer: 'ayer', dia: 'd' },
    en: { buscarEnMensajes: 'Search messages', todos: 'All', noLeidos: 'Unread', sinMensajes: 'No messages yet', tu: 'You: ', sinFiltro: 'No chats match that filter.',
        otrasPersonas: 'Other people', verMas: 'See more in Find People', noEncontre: 'I couldn’t find chats or people matching “{x}”.', buscarComo: 'Search “{x}” in Find People',
        sinChatsCon: 'You have no chats with “{x}”. These people are on the site.', ahora: 'now', ayer: 'yesterday', dia: 'd' },
    fr: { buscarEnMensajes: 'Rechercher dans les messages', todos: 'Tous', noLeidos: 'Non lus', sinMensajes: 'Aucun message pour l’instant', tu: 'Vous : ', sinFiltro: 'Aucune conversation pour ce filtre.',
        otrasPersonas: 'Autres personnes', verMas: 'Voir plus dans Rechercher des personnes', noEncontre: 'Je n’ai trouvé ni conversation ni personne pour « {x} ».', buscarComo: 'Chercher « {x} » dans Rechercher des personnes',
        sinChatsCon: 'Vous n’avez pas de conversation avec « {x} ». Ces personnes sont bien sur le site.', ahora: 'à l’instant', ayer: 'hier', dia: 'j' },
    pt: { buscarEnMensajes: 'Buscar nas mensagens', todos: 'Todas', noLeidos: 'Não lidas', sinMensajes: 'Ainda sem mensagens', tu: 'Você: ', sinFiltro: 'Nenhuma conversa com esse filtro.',
        otrasPersonas: 'Outras pessoas', verMas: 'Ver mais em Buscar Pessoas', noEncontre: 'Não encontrei conversas nem pessoas com “{x}”.', buscarComo: 'Buscar “{x}” em Buscar Pessoas',
        sinChatsCon: 'Você não tem conversas com “{x}”. Estas pessoas estão no site.', ahora: 'agora', ayer: 'ontem', dia: 'd' },
    de: { buscarEnMensajes: 'In Nachrichten suchen', todos: 'Alle', noLeidos: 'Ungelesen', sinMensajes: 'Noch keine Nachrichten', tu: 'Du: ', sinFiltro: 'Keine Chats für diesen Filter.',
        otrasPersonas: 'Weitere Personen', verMas: 'Mehr in „Personen suchen“', noEncontre: 'Ich habe keine Chats oder Personen zu „{x}“ gefunden.', buscarComo: '„{x}“ in „Personen suchen“ suchen',
        sinChatsCon: 'Du hast keine Chats mit „{x}“. Diese Personen sind auf der Seite.', ahora: 'jetzt', ayer: 'gestern', dia: 'T' },
    it: { buscarEnMensajes: 'Cerca nei messaggi', todos: 'Tutti', noLeidos: 'Non letti', sinMensajes: 'Ancora nessun messaggio', tu: 'Tu: ', sinFiltro: 'Nessuna chat con questo filtro.',
        otrasPersonas: 'Altre persone', verMas: 'Vedi altro in Cerca persone', noEncontre: 'Non ho trovato chat né persone con «{x}».', buscarComo: 'Cerca «{x}» in Cerca persone',
        sinChatsCon: 'Non hai chat con «{x}». Queste persone sono sul sito.', ahora: 'adesso', ayer: 'ieri', dia: 'g' },
    nl: { buscarEnMensajes: 'Zoeken in berichten', todos: 'Alle', noLeidos: 'Ongelezen', sinMensajes: 'Nog geen berichten', tu: 'Jij: ', sinFiltro: 'Geen chats met dit filter.',
        otrasPersonas: 'Andere mensen', verMas: 'Meer in Personen zoeken', noEncontre: 'Ik vond geen chats of personen met “{x}”.', buscarComo: '“{x}” zoeken in Personen zoeken',
        sinChatsCon: 'Je hebt geen chats met “{x}”. Deze mensen staan wel op de site.', ahora: 'nu', ayer: 'gisteren', dia: 'd' },
    tr: { buscarEnMensajes: 'Mesajlarda ara', todos: 'Tümü', noLeidos: 'Okunmamış', sinMensajes: 'Henüz mesaj yok', tu: 'Sen: ', sinFiltro: 'Bu filtreyle eşleşen sohbet yok.',
        otrasPersonas: 'Diğer kişiler', verMas: 'Kişi Ara’da daha fazlasını gör', noEncontre: '“{x}” ile eşleşen sohbet veya kişi bulamadım.', buscarComo: '“{x}” için Kişi Ara’da ara',
        sinChatsCon: '“{x}” ile sohbetin yok. Bu kişiler sitede.', ahora: 'şimdi', ayer: 'dün', dia: 'g' },
    ru: { buscarEnMensajes: 'Поиск в сообщениях', todos: 'Все', noLeidos: 'Непрочитанные', sinMensajes: 'Сообщений пока нет', tu: 'Вы: ', sinFiltro: 'Нет чатов по этому фильтру.',
        otrasPersonas: 'Другие люди', verMas: 'Ещё в разделе «Поиск людей»', noEncontre: 'Не нашёл чатов или людей по запросу «{x}».', buscarComo: 'Искать «{x}» в разделе «Поиск людей»',
        sinChatsCon: 'У вас нет чатов с «{x}». Эти люди есть на сайте.', ahora: 'сейчас', ayer: 'вчера', dia: 'д' },
    bg: { buscarEnMensajes: 'Търсене в съобщенията', todos: 'Всички', noLeidos: 'Непрочетени', sinMensajes: 'Още няма съобщения', tu: 'Вие: ', sinFiltro: 'Няма чатове за този филтър.',
        otrasPersonas: 'Други хора', verMas: 'Още в „Търсене на хора“', noEncontre: 'Не намерих чатове или хора за „{x}“.', buscarComo: 'Търси „{x}“ в „Търсене на хора“',
        sinChatsCon: 'Нямате чатове с „{x}“. Тези хора са в сайта.', ahora: 'сега', ayer: 'вчера', dia: 'д' },
    zh: { buscarEnMensajes: '搜索消息', todos: '全部', noLeidos: '未读', sinMensajes: '暂无消息', tu: '你：', sinFiltro: '没有符合此筛选的聊天。',
        otrasPersonas: '其他用户', verMas: '在“搜索用户”中查看更多', noEncontre: '没有找到与“{x}”相关的聊天或用户。', buscarComo: '在“搜索用户”中搜索“{x}”',
        sinChatsCon: '你没有与“{x}”的聊天。以下用户在本站。', ahora: '刚刚', ayer: '昨天', dia: '天' },
    ja: { buscarEnMensajes: 'メッセージを検索', todos: 'すべて', noLeidos: '未読', sinMensajes: 'まだメッセージはありません', tu: 'あなた：', sinFiltro: 'この条件に合うチャットはありません。',
        otrasPersonas: 'ほかのユーザー', verMas: '「ユーザー検索」でさらに見る', noEncontre: '「{x}」に一致するチャットやユーザーは見つかりませんでした。', buscarComo: '「{x}」を「ユーザー検索」で探す',
        sinChatsCon: '「{x}」とのチャットはありません。次のユーザーがサイトにいます。', ahora: 'たった今', ayer: '昨日', dia: '日' },
    ko: { buscarEnMensajes: '메시지 검색', todos: '전체', noLeidos: '읽지 않음', sinMensajes: '아직 메시지가 없습니다', tu: '나: ', sinFiltro: '이 필터에 맞는 채팅이 없습니다.',
        otrasPersonas: '다른 사람', verMas: '사람 검색에서 더 보기', noEncontre: '“{x}”와(과) 일치하는 채팅이나 사람을 찾지 못했습니다.', buscarComo: '사람 검색에서 “{x}” 검색',
        sinChatsCon: '“{x}”와(과)의 채팅이 없습니다. 아래 사람들이 사이트에 있습니다.', ahora: '방금', ayer: '어제', dia: '일' },
    ar: { buscarEnMensajes: 'البحث في الرسائل', todos: 'الكل', noLeidos: 'غير المقروءة', sinMensajes: 'لا توجد رسائل بعد', tu: 'أنت: ', sinFiltro: 'لا توجد محادثات تطابق هذا المرشح.',
        otrasPersonas: 'أشخاص آخرون', verMas: 'عرض المزيد في البحث عن أشخاص', noEncontre: 'لم أجد محادثات أو أشخاصًا بـ «{x}».', buscarComo: 'ابحث عن «{x}» في البحث عن أشخاص',
        sinChatsCon: 'ليست لديك محادثات مع «{x}». هؤلاء الأشخاص موجودون في الموقع.', ahora: 'الآن', ayer: 'أمس', dia: 'ي' },
    hi: { buscarEnMensajes: 'संदेशों में खोजें', todos: 'सभी', noLeidos: 'अपठित', sinMensajes: 'अभी कोई संदेश नहीं', tu: 'आप: ', sinFiltro: 'इस फ़िल्टर से कोई चैट नहीं मिली।',
        otrasPersonas: 'अन्य लोग', verMas: 'लोग खोजें में और देखें', noEncontre: '“{x}” से मेल खाती कोई चैट या व्यक्ति नहीं मिला।', buscarComo: '“{x}” को लोग खोजें में खोजें',
        sinChatsCon: '“{x}” के साथ आपकी कोई चैट नहीं है। ये लोग साइट पर हैं।', ahora: 'अभी', ayer: 'कल', dia: 'दि' }
};
// quechua y aimara: español hasta que los revise un hablante nativo
I18N_MENSAJES_BUSCADOR.qu = I18N_MENSAJES_BUSCADOR.es;
I18N_MENSAJES_BUSCADOR.ay = I18N_MENSAJES_BUSCADOR.es;

// Devuelve el texto en el idioma actual de la página (cae a español si falta). Si se pasa x, reemplaza {x} (sin escapar: escápalo tú al dibujar).
function textoMensajeBuscador(clave, x) {
    var lang = (typeof obtenerIdiomaPreferido === 'function') ? obtenerIdiomaPreferido() : 'es';
    var d = I18N_MENSAJES_BUSCADOR[lang] || I18N_MENSAJES_BUSCADOR.es;
    var t = d[clave] || I18N_MENSAJES_BUSCADOR.es[clave] || '';
    return x === undefined ? t : t.split('{x}').join(x);
}
