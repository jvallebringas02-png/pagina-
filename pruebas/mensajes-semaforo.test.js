// Pruebas del semáforo y el estado único de Mensajes. Ejecutar: node pruebas/mensajes-semaforo.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const p3 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const p1 = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-1.js'), 'utf8');
const am = fs.readFileSync(path.join(raiz, 'js/modules/auth-modales.js'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

// --- Simulación del estado compartido con elementos falsos ---
function el(v) { return { value: v || '', classList: { toggle() {}, add() {}, remove() {} }, getClientRects() { return [1]; } }; }
const ini = p3.indexOf('_estadoMensajes: {'), fin = p3.indexOf('// === CHAT === [FASE 6');
const trozo = p3.slice(ini, fin).trim().replace(/,\s*$/, '');
const dom = { 'convBuscador-flotante': el('juan'), floatingChatWindow: el() };
global.document = { getElementById: id => dom[id] || null };
global.supabase = { removeChannel() {} };
const PU = eval('({' + trozo + ', cargarConversaciones(){ this.llamada = [].slice.call(arguments); }})');
PU._canalConversacionActivo = {}; PU._conversacionAbiertaId = 'c1'; PU._estadoMensajes.convId = 'c1';
PU.activarVista('pagina');
t('el texto de la ventana pasa al estado', PU._estadoMensajes.texto === 'juan');
t('se libera el canal en vivo', PU._canalConversacionActivo === null && PU._conversacionAbiertaId === null);
t('la conversación abierta se conserva en el estado', PU._estadoMensajes.convId === 'c1');
t('la página se carga en modo panel', PU.llamada[1] === 'panel');
PU.activarVista('ventana');
t('la ventana se carga en modo flotante', PU.llamada[1] === 'flotante');
PU.activarVista('ninguna');
t('"ninguna" no carga nada nuevo', PU.llamada[1] === 'flotante');

// --- Estructura en el código ---
t('buscador toma el valor del estado', p3.includes('this.escHtml(this._estadoMensajes.texto)'));
t('pestaña toma el valor del estado', p3.includes("this._estadoMensajes.pestana === 'noleidos'"));
t('al pintar la lista se aplica el filtro guardado', /container\.innerHTML = html;[\s\S]{0,200}this\.filtrarConversaciones\(modo\)/.test(p3));
t('reabre la conversación del estado', p3.includes('convIdAbrir = this._estadoMensajes.convId'));
t('volver a la lista borra la conversación del estado', /volverListaConversaciones[\s\S]{0,400}_estadoMensajes\.convId = null/.test(p3));
t('menuClick usa el semáforo para Mensajes', p1.includes("this.activarVista('pagina')"));
t('menuClick apaga al salir de Mensajes', p1.includes("this.activarVista('ninguna')"));
t('ampliar ya no usa _convIdParaExpandir', !am.includes('_convIdParaExpandir') && !p1.includes('_convIdParaExpandir'));
t('botón verde en la página Mensajes: vuelve al muro y abre la ventana', /_seccionActual === 'mensajes'\) \{\s*PanelUsuario\.menuClick\('inicio'\);[^\n]*\n\s*PanelUsuario\.activarVista\('ventana'\)/.test(am));
t('no marca leído con la pestaña oculta (usa la función marcar_leido)', am.includes("if (!document.hidden) supabase.rpc('marcar_leido'"));
t('nueva conversación en página Mensajes no abre la ventana', p3.includes("this._seccionActual === 'mensajes') { this.cargarConversaciones(convId, 'panel')"));
// --- Cabecera del chat en la ventana (estilo Messenger) ---
const css = fs.readFileSync(path.join(raiz, 'css/estilos.css'), 'utf8');
t('ventana: opciones agrupadas en menú ⋯', p3.includes('chat-menu-btn') && p3.includes('toggleMenuChat'));
t('el menú tiene buscar, traducir, reportar y bloquear', ['toggleBuscarEnChat', 'toggleTraduccionChat', 'reportar-usuario', 'toggleBloqueado'].every(f => /chat-menu-item[\s\S]{0,400}/.test(p3) && p3.slice(p3.indexOf('chat-menu-wrap')).includes(f)));
t('la página conserva los iconos sueltos (botonesCabecera || ...)', p3.includes('botonesCabecera ||') && p3.includes('title="Reportar usuario"'));
t('reportar sigue usando el atajo data-pu-accion', p3.includes("accion === 'reportar-usuario'"));
t('flecha ← visible en la ventana', p3.includes('chat-back-flot') && css.includes('.chat-back-flot'));
t('nombre y subtítulo en una línea con puntos suspensivos', css.includes('.chat-header-nombre') && css.includes('text-overflow: ellipsis'));
t('el menú se cierra al tocar fuera', am.includes("'.chat-menu'") && am.includes('.chat-menu-wrap'));
t('css del menú', ['.chat-menu-btn', '.chat-menu {', '.chat-menu-item'].every(c => css.includes(c)));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
process.exit(mal ? 1 : 0);
