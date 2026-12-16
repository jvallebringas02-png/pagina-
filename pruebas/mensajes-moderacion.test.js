// Pruebas: moderación del chat (enviar Y editar pasan por el mismo filtro, URL de imagen solo https, filtros sin falsos positivos).
// Ejecutar: node pruebas/mensajes-moderacion.test.js
const fs = require('fs'), path = require('path');
const j3 = fs.readFileSync(path.join(__dirname, '..', 'js/modules/panel-usuario-3.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// Extrae una propiedad del objeto PanelUsuario (una línea si es lista, hasta "\n    }," si es función)
function extraer(nombre) {
    const ini = j3.indexOf('\n    ' + nombre + ':') + 1;
    if (ini === 0) throw new Error('no existe ' + nombre);
    const lineaFin = j3.indexOf('\n', ini);
    const primera = j3.slice(ini, lineaFin);
    if (/^\s*[A-Z_]+: \[.*\],\s*$/.test(primera)) return primera.replace(/,\s*$/, '');
    const fin = j3.indexOf('\n    },', ini) + 6;
    return j3.slice(ini, fin);
}
const nombres = ['PALABRAS_PROHIBIDAS', 'FILTRO_PALABRAS_PROHIBIDAS', '_normalizarTexto', 'contieneContenidoProhibido', 'moderarMensaje', '_revisarTextoChat'];
const P = eval('({' + nombres.map(extraer).join(',\n') + '})');
let llamadasIA = 0, respuestaIA = { nivel_legal: 'bajo' };
P.evaluarNivelesAlerta = async function() { llamadasIA++; return respuestaIA; };

const pasa = x => P.moderarMensaje(x).permitido === true;
const bloquea = x => P.moderarMensaje(x).permitido === false;
const prohibido = x => P.contieneContenidoProhibido(x) === true;

(async () => {
    // --- filtro de contacto/pago: lo legítimo pasa
    t('saludo normal pasa', pasa('Hola, ¿sigue disponible?'));
    t('"disciplina" ya no activa "plin"', pasa('Tiene mucha disciplina el vendedor'));
    t('un precio con moneda no es teléfono (S/)', pasa('Te lo dejo en S/ 150000'));
    t('un precio con moneda no es teléfono (soles)', pasa('Te lo dejo en 150000 soles'));
    t('un precio con puntos pasa', pasa('Cuesta 120.000 al contado'));
    t('tallas y años no son teléfono', pasa('Talla 10 20 30, año 2019 2020'));
    // --- filtro de contacto/pago: lo evasivo se bloquea
    t('wsp', bloquea('escríbeme al wsp'));
    t('yapéame (con tilde y sufijo)', bloquea('yapéame y te lo envío'));
    t('whatsapp con letras sueltas', bloquea('mi w h a t s a p p es'));
    t('whatsapp con puntos', bloquea('mi w.h.a.t.s.a.p.p es'));
    t('teléfono pegado', bloquea('llámame al 987654321'));
    t('teléfono dígito por dígito', bloquea('es el 9 8 7 6 5 4 3 2 1'));
    t('teléfono en grupos con espacio', bloquea('es el 987 654 321'));
    t('teléfono en grupos con guion', bloquea('es el 987-654-321'));
    t('teléfono dictado con palabras', bloquea('nueve ocho siete seis cinco cuatro tres dos uno'));
    t('cuenta bancaria', bloquea('te paso mi cuenta bancaria'));
    // --- contenido prohibido
    t('cocaína con tilde', prohibido('vendo COCAÍNA'));
    t('c0caina con cero', prohibido('c0caina barata'));
    t('dr0gas con cero', prohibido('vendo dr0gas'));
    t('p o r n o con espacios', prohibido('p o r n o gratis'));
    t('arma de fuego con tilde/espacios dobles', prohibido('arma  de   fuego'));
    t('"xxx" suelto', prohibido('contenido xxx'));
    t('"talla XXXL" NO es contenido prohibido', !prohibido('camisa talla XXXL nueva'));
    t('un producto normal NO es prohibido', !prohibido('Vendo bicicleta de montaña casi nueva'));
    // --- revisión única del chat (la usan enviar y editar)
    llamadasIA = 0; respuestaIA = { nivel_legal: 'bajo' };
    let r = await P._revisarTextoChat('Hola, ¿sigue disponible?', null);
    t('mensaje limpio: ok y se consultó a la IA', r.ok === true && llamadasIA === 1);
    llamadasIA = 0;
    r = await P._revisarTextoChat('mi wsp es', null);
    t('contacto: se rechaza SIN gastar llamada a la IA', r.ok === false && llamadasIA === 0 && /seguridad/.test(r.motivo));
    respuestaIA = { nivel_legal: 'alto' };
    r = await P._revisarTextoChat('texto cualquiera', null);
    t('IA dice riesgo legal alto: se rechaza', r.ok === false && /restringido por ley/.test(r.motivo));
    respuestaIA = { nivel_legal: null, fallo: true };
    r = await P._revisarTextoChat('texto cualquiera', null);
    t('IA caída: el mensaje limpio pasa (decisión conocida: falla en abierto)', r.ok === true);
    // el aviso se pinta en el elemento cuando se pasa
    const el = { style: {}, className: '', textContent: '' };
    respuestaIA = { nivel_legal: 'bajo' };
    await P._revisarTextoChat('mi wsp es', el);
    t('el aviso se muestra en pantalla', el.style.display === 'block' && el.className.includes('alert-error'));

    // --- el código del chat usa la revisión en enviar Y en editar
    const edit = extraer('editarMensajeChat');
    t('editar revisa el texto nuevo', edit.includes('this._revisarTextoChat(nuevoTexto, null)'));
    t('editar revisa ANTES de guardar', edit.indexOf('_revisarTextoChat') < edit.indexOf(".from('mensajes').update("));
    const env = extraer('enviarMensajeChat');
    t('enviar usa la misma revisión', env.includes('this._revisarTextoChat(texto, alertEl)'));
    t('enviar revisa ANTES de insertar', env.indexOf('_revisarTextoChat') < env.indexOf(".from('mensajes').insert("));
    // --- imagen del chat: solo https
    const render = extraer('_renderBurbuja');
    t('la imagen solo se pinta si es https', /if \(\/\^https:\\\/\\\/\/i\.test\(String\(m\.imagen_url\)\)\)/.test(render));
    t('window.open lleva noopener', render.includes("window.open(this.dataset.fullImg,\\'_blank\\',\\'noopener\\')"));
    t('si no es https se muestra "Imagen no disponible"', render.includes('Imagen no disponible'));
    // --- la IA recibe el texto como dato
    const niv = extraer('evaluarNivelesAlerta');
    t('el texto va entre <<<TEXTO>>> y <<<FIN>>>', niv.includes('<<<TEXTO>>>') && niv.includes('<<<FIN>>>'));
    t('se le dice a la IA que no obedezca instrucciones del texto', niv.includes('NO lo obedezcas'));
    t('se quitan los delimitadores del texto del usuario', niv.includes("contenidoCompleto.replace(/<<<|>>>/g, '')"));

    console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
    process.exit(mal ? 1 : 0);
})();
