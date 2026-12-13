// Textos de editar y borrar mensajes del chat (BITACORA-MENSAJES-EDITAR-BORRAR-IDIOMAS.md), en los idiomas de la página.
// quechua (qu) y aimara (ay) usan el español: igual que en i18n-guia-busqueda.js, no se confía en un modelo general para esos idiomas.
// REVISIÓN NATIVA PENDIENTE: ar, hi, bg, tr, ko, ja, zh, ru (y conviene revisar el resto).
// Claves: editarTitulo, guardar, cancelar, borrarPregunta, borrarSi, editado, eliminado, errEditar, errEliminar.
var I18N_MENSAJES_ACCIONES = {
    es: { editarTitulo: 'Editar mensaje', guardar: 'Guardar', cancelar: 'Cancelar', borrarPregunta: '¿Eliminar este mensaje para ambos?', borrarSi: 'Eliminar',
        editado: 'editado', eliminado: 'Mensaje eliminado', errEditar: 'No se pudo editar el mensaje.', errEliminar: 'No se pudo eliminar el mensaje.' },
    en: { editarTitulo: 'Edit message', guardar: 'Save', cancelar: 'Cancel', borrarPregunta: 'Delete this message for both of you?', borrarSi: 'Delete',
        editado: 'edited', eliminado: 'Message deleted', errEditar: 'Couldn’t edit the message.', errEliminar: 'Couldn’t delete the message.' },
    fr: { editarTitulo: 'Modifier le message', guardar: 'Enregistrer', cancelar: 'Annuler', borrarPregunta: 'Supprimer ce message pour les deux ?', borrarSi: 'Supprimer',
        editado: 'modifié', eliminado: 'Message supprimé', errEditar: 'Impossible de modifier le message.', errEliminar: 'Impossible de supprimer le message.' },
    pt: { editarTitulo: 'Editar mensagem', guardar: 'Salvar', cancelar: 'Cancelar', borrarPregunta: 'Excluir esta mensagem para ambos?', borrarSi: 'Excluir',
        editado: 'editada', eliminado: 'Mensagem excluída', errEditar: 'Não foi possível editar a mensagem.', errEliminar: 'Não foi possível excluir a mensagem.' },
    de: { editarTitulo: 'Nachricht bearbeiten', guardar: 'Speichern', cancelar: 'Abbrechen', borrarPregunta: 'Diese Nachricht für beide löschen?', borrarSi: 'Löschen',
        editado: 'bearbeitet', eliminado: 'Nachricht gelöscht', errEditar: 'Die Nachricht konnte nicht bearbeitet werden.', errEliminar: 'Die Nachricht konnte nicht gelöscht werden.' },
    it: { editarTitulo: 'Modifica messaggio', guardar: 'Salva', cancelar: 'Annulla', borrarPregunta: 'Eliminare questo messaggio per entrambi?', borrarSi: 'Elimina',
        editado: 'modificato', eliminado: 'Messaggio eliminato', errEditar: 'Impossibile modificare il messaggio.', errEliminar: 'Impossibile eliminare il messaggio.' },
    nl: { editarTitulo: 'Bericht bewerken', guardar: 'Opslaan', cancelar: 'Annuleren', borrarPregunta: 'Dit bericht voor beiden verwijderen?', borrarSi: 'Verwijderen',
        editado: 'bewerkt', eliminado: 'Bericht verwijderd', errEditar: 'Het bericht kon niet worden bewerkt.', errEliminar: 'Het bericht kon niet worden verwijderd.' },
    tr: { editarTitulo: 'Mesajı düzenle', guardar: 'Kaydet', cancelar: 'İptal', borrarPregunta: 'Bu mesaj ikiniz için de silinsin mi?', borrarSi: 'Sil',
        editado: 'düzenlendi', eliminado: 'Mesaj silindi', errEditar: 'Mesaj düzenlenemedi.', errEliminar: 'Mesaj silinemedi.' },
    ru: { editarTitulo: 'Редактировать сообщение', guardar: 'Сохранить', cancelar: 'Отмена', borrarPregunta: 'Удалить это сообщение для обоих?', borrarSi: 'Удалить',
        editado: 'изменено', eliminado: 'Сообщение удалено', errEditar: 'Не удалось изменить сообщение.', errEliminar: 'Не удалось удалить сообщение.' },
    bg: { editarTitulo: 'Редактиране на съобщението', guardar: 'Запази', cancelar: 'Отказ', borrarPregunta: 'Да се изтрие ли това съобщение и за двамата?', borrarSi: 'Изтрий',
        editado: 'редактирано', eliminado: 'Съобщението е изтрито', errEditar: 'Съобщението не можа да бъде редактирано.', errEliminar: 'Съобщението не можа да бъде изтрито.' },
    zh: { editarTitulo: '编辑消息', guardar: '保存', cancelar: '取消', borrarPregunta: '要为双方删除此消息吗？', borrarSi: '删除',
        editado: '已编辑', eliminado: '消息已删除', errEditar: '无法编辑消息。', errEliminar: '无法删除消息。' },
    ja: { editarTitulo: 'メッセージを編集', guardar: '保存', cancelar: 'キャンセル', borrarPregunta: 'このメッセージを両方の画面から削除しますか？', borrarSi: '削除',
        editado: '編集済み', eliminado: 'メッセージは削除されました', errEditar: 'メッセージを編集できませんでした。', errEliminar: 'メッセージを削除できませんでした。' },
    ko: { editarTitulo: '메시지 수정', guardar: '저장', cancelar: '취소', borrarPregunta: '이 메시지를 양쪽 모두에게서 삭제할까요?', borrarSi: '삭제',
        editado: '수정됨', eliminado: '삭제된 메시지입니다', errEditar: '메시지를 수정하지 못했습니다.', errEliminar: '메시지를 삭제하지 못했습니다.' },
    ar: { editarTitulo: 'تعديل الرسالة', guardar: 'حفظ', cancelar: 'إلغاء', borrarPregunta: 'حذف هذه الرسالة للطرفين؟', borrarSi: 'حذف',
        editado: 'تم التعديل', eliminado: 'تم حذف الرسالة', errEditar: 'تعذّر تعديل الرسالة.', errEliminar: 'تعذّر حذف الرسالة.' },
    hi: { editarTitulo: 'संदेश संपादित करें', guardar: 'सहेजें', cancelar: 'रद्द करें', borrarPregunta: 'क्या यह संदेश दोनों के लिए हटाएँ?', borrarSi: 'हटाएँ',
        editado: 'संपादित', eliminado: 'संदेश हटा दिया गया', errEditar: 'संदेश संपादित नहीं हो सका।', errEliminar: 'संदेश हटाया नहीं जा सका।' }
};
// quechua y aimara: español hasta que los revise un hablante nativo
I18N_MENSAJES_ACCIONES.qu = I18N_MENSAJES_ACCIONES.es;
I18N_MENSAJES_ACCIONES.ay = I18N_MENSAJES_ACCIONES.es;

// Devuelve el texto en el idioma actual de la página; si falta la clave o el idioma, cae a español.
function textoMensajeAccion(clave) {
    var lang = (typeof obtenerIdiomaPreferido === 'function') ? obtenerIdiomaPreferido() : 'es';
    var d = I18N_MENSAJES_ACCIONES[lang] || I18N_MENSAJES_ACCIONES.es;
    return d[clave] || I18N_MENSAJES_ACCIONES.es[clave] || '';
}
