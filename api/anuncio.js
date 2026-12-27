// Vercel: entrega a las redes la foto y el título de un anuncio, y lleva a la persona a verlo.
const SUPABASE_URL = 'https://kqazkraxlqncfcwbbsps.supabase.co';

const limpiar = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

module.exports = async (req, res) => {
    const id = String((req.query && req.query.id) || '');
    const valido = /^[0-9a-f-]{36}$/i.test(id);
    const origen = 'https://' + req.headers.host;
    const destino = valido ? '/?producto=' + id : '/';
    let titulo = 'remarket-db';
    let descripcion = 'Compra, vende, intercambia y dona artículos.';
    let foto = '';
    try {
        if (valido) {
            // Clave pública (anon), la misma que usa la página
            const clave = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxYXprcmF4bHFuY2Zjd2Jic3BzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MzA0NDEsImV4cCI6MjA5NzQwNjQ0MX0.C4cdFMTPNAjjBahz5xBl9s1OpnqyvQVrUmzVYCreiLo';
            const r = await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${id}&estado=eq.aprobado&select=titulo,descripcion,precio,fotos`,
                { headers: { apikey: clave, Authorization: 'Bearer ' + clave } });
            const p = r.ok ? (await r.json())[0] : null;
            if (p) {
                titulo = p.titulo + (Number(p.precio) > 0 ? ' – S/ ' + p.precio : '');
                descripcion = String(p.descripcion || descripcion).slice(0, 160);
                foto = [].concat(p.fotos || [])[0] || '';
            }
        }
    } catch (e) {
        console.error('anuncio:', e);
    }
    // Con ?img=1 entrega la foto entera y centrada (1200 x 630), servida desde nuestra propia página
    if (req.query.img) {
        if (foto) {
            try {
                const r = await fetch('https://wsrv.nl/?url=' + encodeURIComponent(foto) + '&w=1200&h=630&fit=contain&bg=f3f4f6&cbg=f3f4f6&output=jpg');
                if (r.ok) {
                    const bytes = Buffer.from(await r.arrayBuffer());
                    res.setHeader('Content-Type', 'image/jpeg');
                    res.setHeader('Cache-Control', 'public, s-maxage=86400');
                    res.status(200).send(bytes);
                    return;
                }
            } catch (e) {
                console.error('anuncio imagen:', e);
            }
        }
        res.setHeader('Location', foto || origen + '/portada.png');
        res.status(302).end();
        return;
    }
    foto = foto ? origen + '/api/anuncio?id=' + id + '&img=1' : origen + '/portada.png';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    res.status(200).send(`<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${limpiar(titulo)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="remarket-db">
<meta property="og:url" content="${limpiar(origen + '/api/anuncio?id=' + (valido ? id : ''))}">
<meta property="og:title" content="${limpiar(titulo)}">
<meta property="og:description" content="${limpiar(descripcion)}">
${foto ? `<meta property="og:image" content="${limpiar(foto)}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
</head><body>
<p><a href="${destino}">Ver el anuncio</a></p>
<script>location.replace(${JSON.stringify(destino)});</script>
</body></html>`);
};
