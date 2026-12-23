// Pruebas: fotos del chat (tipo real, reducción, revisión, huérfanos) y comentarios (filtro, reportar). Ejecutar: node pruebas/fotos-comentarios.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const j1 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-1.js'), 'utf8');
const j2 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-2.js'), 'utf8');
const j3 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }
function extraer(src, nombre) {
    const ini = src.indexOf('\n    ' + nombre + ':') + 1;
    if (ini === 0) throw new Error('no existe ' + nombre);
    return src.slice(ini, src.indexOf('\n    },', ini) + 6);
}
function antes(src, a, b) { const i = src.indexOf(a), k = src.indexOf(b); return i > -1 && k > -1 && i < k; }

// --- limpieza: las copias de la raíz ya no existen
t('no hay panel-usuario-2.js suelto en la raíz', !fs.existsSync(path.join(raiz, 'panel-usuario-2.js')));
t('no hay panel-usuario-3.js suelto en la raíz', !fs.existsSync(path.join(raiz, 'panel-usuario-3.js')));
t('el comentario de NSFW_UMBRAL ya no dice 0.75', !/0\.75 = equilibrado/.test(j3) && /NSFW_UMBRAL: 0\.60/.test(j3));

// --- tipo real de la imagen (se lee el contenido, no el nombre)
const P = eval('({' + extraer(j3, '_tipoRealImagen') + '})');
const blob = (bytes) => new Blob([Uint8Array.from(bytes)]);
const relleno = [0, 0, 0, 0, 0, 0, 0, 0];
(async () => {
    t('JPEG se reconoce', await P._tipoRealImagen(blob([0xFF, 0xD8, 0xFF, 0xE0].concat(relleno))) === 'image/jpeg');
    t('PNG se reconoce', await P._tipoRealImagen(blob([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].concat(relleno))) === 'image/png');
    t('WebP se reconoce', await P._tipoRealImagen(blob([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50])) === 'image/webp');
    t('GIF no se acepta en el chat', await P._tipoRealImagen(blob([0x47, 0x49, 0x46, 0x38, 0x39, 0x61].concat(relleno))) === null);
    t('un ejecutable renombrado a .jpg no pasa', await P._tipoRealImagen(blob([0x4D, 0x5A, 0x90, 0x00].concat(relleno))) === null);
    t('un archivo vacío no revienta', await P._tipoRealImagen(blob([])) === null);
    t('SVG/HTML renombrado no pasa', await P._tipoRealImagen(new Blob(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'])) === null);

    // --- orden del envío de la foto del chat
    const f = extraer(j3, 'enviarFotoChat');
    t('chat: primero el tipo real, luego reducir, luego fotoEsSegura, luego subir, luego guardar',
        antes(f, '_tipoRealImagen', '_reducirFotoChat') && antes(f, '_reducirFotoChat', 'fotoEsSegura') && antes(f, 'fotoEsSegura', '.upload(') && antes(f, '.upload(', "from('mensajes').insert"));
    t('chat: la foto revisada es la reducida (la que se sube)', /fotoEsSegura\(foto\)/.test(f) && /\.upload\(path, foto/.test(f));
    t('chat: la extensión no sale del nombre del archivo', !/archivo\.name/.test(f) && /\.jpg'/.test(f));
    t('chat: el motivo real queda en la consola', (f.match(/console\.error\(/g) || []).length >= 2 && /etapa/.test(f));
    t('chat: si el mensaje se rechaza se borra la foto subida', /if \(error\) \{\s*await this\._borrarFotoHuerfana\(path\)/.test(f));
    t('chat: si algo falla después de subir también se borra', /if \(path\) await this\._borrarFotoHuerfana\(path\)/.test(f));
    t('chat: no hay doble envío y se limpia el input', f.includes('_enviandoFotoChat') && f.includes("inputFoto.value = ''"));
    t('chat: se sigue usando el aviso de privacidad', f.includes('_esRechazoPrivacidad(error)'));
    t('chat: el selector solo ofrece JPG/PNG/WebP', j3.includes('accept="image/jpeg,image/png,image/webp"'));
    t('reducir: lado máximo 1280 en el chat y se redibuja en canvas', /FOTO_CHAT_LADO_MAX: 1280/.test(j3) && /_reducirImagen\(file, this\.FOTO_CHAT_LADO_MAX\)/.test(j3) && /drawImage/.test(extraer(j3, '_reducirImagen')) && /toBlob/.test(extraer(j3, '_reducirImagen')));
    t('ayudante común: tipo real, peso, reducir y luego filtro', antes(extraer(j3, '_prepararFotoSegura'), '_tipoRealImagen', '_reducirImagen') && antes(extraer(j3, '_prepararFotoSegura'), '_reducirImagen', 'fotoEsSegura'));
    t('publicaciones: usan el ayudante y la foto reducida es la que se revisa en QR y se sube', /_prepararFotoSegura\(f, \{[^}]*permitirGif: true/.test(j3) && /f = prep\.archivo/.test(j3) && antes(j3, 'f = prep.archivo', 'fotoTieneQRProhibido(f)'));
    t('publicaciones: la extensión de la ruta sale del tipo, no del nombre (en las dos subidas)', (j3.match(/var ext = this\._extensionImagen\(archivo\);/g) || []).length === 2 && !/archivo\.name\.split/.test(j3));
    t('perfil y portada: usan el ayudante, sin GIF, y suben la foto reducida', /_subirImagenCuenta/.test(j2) && /permitirGif: false/.test(extraer(j2, '_subirImagenCuenta')) && /upload\(path, prep\.archivo/.test(extraer(j2, '_subirImagenCuenta')) && !/\.upload\(path, file\)/.test(j2));
    t('perfil y portada: tamaños 800 y 1600 y selector sin GIF', /FOTO_PERFIL_LADO_MAX: 800/.test(j3) && /FOTO_PORTADA_LADO_MAX: 1600/.test(j3) && (j2.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || []).length === 2);
    t('perfil: si el perfil no se actualiza se borra la foto subida', /_borrarFotoHuerfana\(path, cfg\.bucket\)/.test(j2));

    // --- fotos de publicaciones: tope de peso
    t('publicaciones: se rechaza la foto que pesa de más', /f\.size > this\.FOTO_PUBLICACION_MAX_BYTES/.test(j3));
    t('publicaciones: el tope se revisa antes de la revisión de contenido', antes(j3, 'f.size > this.FOTO_PUBLICACION_MAX_BYTES', 'fotoEsSegura(f)') || antes(j3, 'f.size > this.FOTO_PUBLICACION_MAX_BYTES', 'qrCheck'));

    // --- comentarios: filtro antes de guardar
    const c = extraer(j2, 'enviarComentarioFB');
    t('comentarios: se revisa el texto antes de guardar', antes(c, 'moderarMensaje', "from('comentarios')") && antes(c, 'contieneContenidoProhibido', "from('comentarios')"));
    t('comentarios: tope de largo igual al del disparador', /COMENTARIO_MAX_LARGO: 1000/.test(j2) && /maxlength="1000"/.test(j1));
    t('comentarios: el error 23514 del disparador da un aviso claro', /e\.code === '23514'/.test(c));

    // --- comentarios: filtro con el módulo real
    const S = eval('({' + extraer(j3, '_normalizarTexto') + ',\n' + extraer(j3, 'contieneContenidoProhibido') + ',\n' + extraer(j3, 'moderarMensaje') + ',\nPALABRAS_PROHIBIDAS: ' + j3.match(/PALABRAS_PROHIBIDAS: (\[[^\]]*\])/)[1] + ',\nFILTRO_PALABRAS_PROHIBIDAS: ' + j3.match(/FILTRO_PALABRAS_PROHIBIDAS: (\[[^\]]*\])/)[1] + '})');
    t('filtro: bloquea "escríbeme al whatsapp"', !S.moderarMensaje('escríbeme al whatsapp').permitido);
    t('filtro: bloquea teléfono suelto', !S.moderarMensaje('llámame al 987654321').permitido);
    t('filtro: deja pasar una pregunta normal', S.moderarMensaje('¿Sigue disponible? ¿Hacen envíos?').permitido);
    t('filtro: deja pasar un precio con moneda', S.moderarMensaje('Lo dejas en S/ 150000?').permitido);
    t('filtro: bloquea drogas', S.contieneContenidoProhibido('venden c0caina'));
    t('filtro: "talla xxxl" no se bloquea', !S.contieneContenidoProhibido('tienen talla xxxl'));

    // --- reportar comentarios
    t('comentarios ajenos tienen botón Reportar; los propios, Eliminar', /esMio \? `<button class="delete-btn"[^\n]*: `<button class="report-btn"[^\n]*reportarComentario/.test(j2));
    const r = extraer(j2, 'reportarComentario');
    t('reportar: no se puede reportar un comentario propio', r.includes('autorId === usuarioActual.id'));
    t('reportar: la vista previa entra con textContent', r.includes("getElementById('reportarPregunta').textContent") && !/innerHTML\s*=/.test(r));
    t('reportar: se manda solo comentario_id (sin copiar el texto)', /datos\.comentario_id = this\._comentarioReportando/.test(j2) && !/texto_comentario/.test(j2));
    t('reportar: los otros reportes limpian el comentario pendiente', (j2.match(/this\._comentarioReportando = null;/g) || []).length >= 4);
    t('reportar: el aviso de duplicado distingue comentario', /Ya reportaste este comentario/.test(j2));

    // --- SQL
    const sc = fs.readFileSync(path.join(raiz, 'sql/comentarios-moderacion.sql'), 'utf8').split('-- ============ VOLVER ATRÁS')[0];
    t('sql comentarios: disparador de moderación con error 23514', /before insert or update of texto on public\.comentarios/.test(sc) && /23514/.test(sc));
    t('sql comentarios: mismo largo (1000) que la página', /length\(new\.texto\) > 1000/.test(sc));
    t('sql comentarios: reportes con comentario_id y duplicados bloqueados', /add column if not exists comentario_id/.test(sc) && /reportes_unico_por_comentario/.test(sc));
    t('sql comentarios: el autor sale de la base, no de la página', /new\.usuario_reportado_id := c\.usuario_id/.test(sc));
    const sb = fs.readFileSync(path.join(raiz, 'sql/fotos-bucket-y-carpetas.sql'), 'utf8').split('-- ============ VOLVER ATRÁS')[0];
    t('sql bucket: límite de peso y tipos', /file_size_limit = 10485760/.test(sb) && /allowed_mime_types = array\['image\/jpeg', 'image\/png', 'image\/webp', 'image\/gif'\]/.test(sb));
    t('sql bucket: reglas restrictivas de carpeta propia (insert, update, delete)', (sb.match(/as restrictive for (insert|update|delete)/g) || []).length === 3);

    console.log(ok + ' bien, ' + mal + ' mal');
    process.exit(mal ? 1 : 0);
})();
