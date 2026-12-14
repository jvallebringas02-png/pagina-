// Pruebas del buscador híbrido de Mensajes (chats + "Otras personas"). Ejecutar: node pruebas/mensajes-otras-personas.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(raiz, 'js/modules/panel-usuario-3.js'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'css/estilos.css'), 'utf8');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }

t('sin fecha si el chat no tiene mensajes', js.includes("ultimo ? this.tiempoCorto(ultimo.created_at) : ''") && !js.includes('ultimo.created_at : c.updated_at'));
t('cuadro igual al de Buscar Personas', js.includes('type="search"') && js.includes('name="buscar-mensajes-') && js.includes('autocorrect="off"'));
t('chat lleva el id de la otra persona', js.includes('data-otro-id='));
t('hay contenedor Otras personas', js.includes('id="convOtras-'));
t('filtrar llama a Otras personas', /filtrarConversaciones[\s\S]{0,1500}_otrasPersonasMensajes\(modo/.test(js));
t('mínimo 2 letras', js.includes('q.length < 2'));
t('espera 500 ms', /_otrasPersonasMensajes[\s\S]{0,4500}\}, 500\);/.test(js));
t('máximo 5 personas', js.includes('.slice(0, 5);') && js.includes("textoMensajeBuscador('otrasPersonas')"));
t('no muestra a ti ni a bloqueados ni a quien ya tiene chat', js.includes('u.id !== usuarioActual.id') && js.includes('bloqueados.indexOf(u.id) === -1') && js.includes('!yaConChat[u.id]'));
t('ignora respuestas viejas', js.includes('seq !== self._seqOtrasPersonas'));
t('usa el motor por capas (canal panelChat)', /_otrasPersonasMensajes[\s\S]{0,1500}buscarPersonasDesdeAsistente\(q, null, null, 'panelChat'\)/.test(js));
t('enlace Ver más en Buscar Personas', js.includes("textoMensajeBuscador('verMas')") && js.includes('verMasEnBuscarPersonas'));
t('guía con botón si no hay nada', js.includes("textoMensajeBuscador('noEncontre', q)") && js.includes("textoMensajeBuscador('buscarComo', q)"));
t('texto del usuario escapado', js.includes("var qSeguro = self.escHtml(q);"));
t('chat nuevo revisa bloqueados', /iniciarConversacionDirecta[\s\S]{0,900}bloqueadosYo\.indexOf\(otroId\) !== -1/.test(js));
t('css de Otras personas', ['.conv-otras-titulo', '.conv-otras-mas', '.conv-otras-guia'].every(c => css.includes(c)));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' pruebas)');
process.exit(mal ? 1 : 0);
