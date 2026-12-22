// Revisa por TEXTO el SQL del Paso 1 (cola de fotos). La prueba real (con permisos) se hizo aparte en un Postgres de prueba.
// Ejecutar: node pruebas/fotos-cola-base.test.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const s = fs.readFileSync(path.join(raiz, 'sql-cola/TODO-EN-UNO.sql'), 'utf8');
const sql = s.replace(/--.*$/gm, '');
let ok = 0, mal = 0;
function t(n, c) { if (c) ok++; else { mal++; console.log('FALLA:', n); } }
t('no tiene líneas de ==== (daban error en Supabase)', !/={4,}/.test(s));
t('revisa que exista usuarios.es_admin', /column_name = 'es_admin'/.test(sql) && /raise exception/.test(sql));
t('tabla fotos_revision con estados', /create table if not exists public\.fotos_revision/.test(sql) && /'pendiente', 'aprobada', 'dudosa', 'rechazada'/.test(sql));
t('orígenes permitidos', /'publicacion', 'perfil', 'portada', 'chat'/.test(sql));
t('tabla fotos_veredictos con 3 veredictos', /'segura', 'dudosa', 'prohibida'/.test(sql));
t('RLS activado en las dos tablas', /alter table public\.fotos_revision enable row level security/.test(sql) && /alter table public\.fotos_veredictos enable row level security/.test(sql));
t('veredictos: nadie con sesión (solo servidor)', /revoke all on public\.fotos_veredictos from anon, authenticated/.test(sql));
t('cola: anon sin permisos', /revoke all on public\.fotos_revision from anon, authenticated/.test(sql));
t('insertar: solo propia, pendiente, en su carpeta', /usuario_id = auth\.uid\(\)/.test(sql) && /estado = 'pendiente'/.test(sql) && /bucket = 'fotos-pendientes'/.test(sql) && /ruta like auth\.uid\(\)::text/.test(sql));
t('actualizar: solo admin', /fotos_cola_admin_actualiza[\s\S]*?using \(public\.fotos_es_admin\(\)\)/.test(sql));
t('no hay política de borrar en la cola', !/on public\.fotos_revision\s+for delete/.test(sql));
t('función admin es security definer con search_path fijo', /security definer/.test(sql) && /set search_path = public/.test(sql));
t('bucket fotos-pendientes PRIVADO, 3 MB, solo jpeg', /'fotos-pendientes', 'fotos-pendientes', false, 3145728, array\['image\/jpeg'\]/.test(sql) && /set public = false/.test(sql));
t('3 reglas de storage solo para ese bucket', (sql.match(/create policy "fotos_pend_[a-z_]+" on storage\.objects/g) || []).length === 3 && (sql.match(/bucket_id = 'fotos-pendientes'/g) || []).length >= 3);
t('se puede correr varias veces (drop policy if exists / if not exists)', (sql.match(/drop policy if exists/g) || []).length === 6 && !/create table (?!if not exists)/.test(sql));
t('no toca otras tablas ni buckets existentes', !/(alter|drop|update|delete)\s+(table\s+)?(public\.)?(usuarios|productos|publicaciones|mensajes|conversaciones)\b/i.test(sql) && !/on conflict \(id\) do update[\s\S]*avatars/.test(sql));
t('termina con una consulta de comprobación', /order by 1, 2;\s*$/.test(sql));
console.log(mal ? 'HAY FALLAS: ' + mal : 'TODO BIEN (' + ok + ' comprobaciones)');
if (mal) process.exit(1);
