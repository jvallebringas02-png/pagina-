// Pruebas de las piezas puras de la matriz de Compartir (sin dependencias). Ejecutar: node pruebas/compartir-matriz.test.js
var assert = require('assert');
var M = require('../js/modules/compartir-matriz.js');
var DIA = 86400000, ahora = Date.UTC(2027, 0, 2, 12);
var n = 0;
function ok(c, m) { assert.ok(c, m); n++; }
function eq(a, b, m) { assert.deepStrictEqual(a, b, m); n++; }

// actividad
eq(M.etiquetaActividad(null, ahora), null, 'sin dato no se inventa');
eq(M.etiquetaActividad('basura', ahora), null);
eq(M.etiquetaActividad(new Date(ahora - 3600000).toISOString(), ahora), 'hoy');
eq(M.etiquetaActividad(new Date(ahora - 3 * DIA).toISOString(), ahora), 'semana');
eq(M.etiquetaActividad(new Date(ahora - 20 * DIA).toISOString(), ahora), 'mes');
eq(M.etiquetaActividad(new Date(ahora - 90 * DIA).toISOString(), ahora), 'antiguo');
eq(M.etiquetaActividad(new Date(ahora + 5 * DIA).toISOString(), ahora), 'hoy', 'fecha futura no rompe');

// resumen de anuncios
var prods = [
  { usuario_id: 'a', categoria: 'Comida', vistas: 10, likes_count: 2 },
  { usuario_id: 'a', categoria: 'Comida', vistas: 5, likes_count: 1 },
  { usuario_id: 'a', categoria: 'Ropa', vistas: null, likes_count: 'x' },
  { usuario_id: 'a', categoria: 'General', vistas: 1, likes_count: 0 },
  { usuario_id: 'a', categoria: 'Otros', vistas: 0, likes_count: 0 },
  { usuario_id: 'b', categoria: 'Tecnología', vistas: 99, likes_count: 99 }
];
var r = M.resumenAnuncios('a', prods);
eq(r.anuncios, 5); eq(r.vistas, 16); eq(r.likes, 3); eq(r.rubros, ['Comida', 'Ropa'], 'top 2 sin General/Otros');
var r2 = M.resumenAnuncios('a', prods, function (p) { return p.categoria !== 'Comida'; });
eq(r2.anuncios, 3, 'respeta la validación del motor');
eq(M.resumenAnuncios('z', prods), { anuncios: 0, rubros: [], vistas: 0, likes: 0 });
eq(M.resumenAnuncios('a', null).anuncios, 0);

// fila
var f = M.armarFila(
  { id: 'a', nombres: 'Ana', apellidos: 'Pérez', ubicacion: { ciudad: 'Sofía', pais: 'Bulgaria' }, foto_perfil: 'x.jpg' },
  { perfiles: [{ id: 'a', ultima_conexion: new Date(ahora - 1000).toISOString() }], productos: prods }, null, ahora);
eq(f.nombre, 'Ana Pérez'); eq(f.ciudad, 'Sofía'); eq(f.actividad, 'hoy'); eq(f.anuncios, 5);
ok(!('telefono' in f) && !('correo' in f) && !('email' in f), 'la fila nunca lleva teléfono ni correo');
var f2 = M.armarFila({ id: 'q', nombre_usuario: 'qq' }, { perfiles: [], productos: [] }, null, ahora);
eq(f2.nombre, 'qq'); eq(f2.actividad, null);

// texto, páginas, iniciales
eq(M.armarTexto('Comida', ' pizza '), 'Comida pizza'); eq(M.armarTexto('', ''), ''); eq(M.armarTexto('Ropa', ''), 'Ropa');
var lista = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
eq(M.paginar(lista, 1).items, [1, 2, 3, 4, 5]); eq(M.paginar(lista, 3).items, [11]); eq(M.paginar(lista, 99).pagina, 3);
eq(M.paginar(lista, -4).pagina, 1); eq(M.paginar([], 1), { items: [], pagina: 1, paginas: 1 });
eq(M.iniciales('Ana María Pérez'), 'AP'); eq(M.iniciales('ana'), 'A'); eq(M.iniciales(''), '?');
eq(M.POR_PAGINA, 5); eq(M.MAX_POR_ENVIO, 10);
console.log('TODO BIEN (' + n + ')');
