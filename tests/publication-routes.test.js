import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createServer as createTcpServer } from 'node:net';
import { once } from 'node:events';
import { join } from 'node:path';
import test from 'node:test';

const filename = '12345678-1234-1234-1234-123456789abc.png';
const imagePath = `covers/${filename}`;

test('publicar, editar y retirar actualiza las rutas sin recompilar', { timeout: 60000 }, async (t) => {
  let published = false;
  let title = 'Una reseña';
  let rating = 4;
  let series = 'La saga';
  let readEnd = '2024-12-31';
  let unavailable = false;
  const api = createServer((request, response) => {
    if (request.url.startsWith('/rest/v1/rpc/blog_published_reviews')) {
      if (unavailable) {
        response.writeHead(503, { 'content-type': 'application/json' }).end('{"message":"no disponible"}');
        return;
      }
      const rows = published ? [{
        slug: 'una-resena', title, book_author: 'Autora', series, author: 'Amerik',
        description: 'Descripción', genre: 'Fantasía', tags: ['Fantasía'],
        published_on: '2025-01-18', rating, tears: null, spice: null,
        read_start: null, read_end: readEnd, page_count: null, cover_url: null,
        cover_path: imagePath, cover_alt: 'Portada', body_markdown: 'Opinión',
        context_images: [{ path: imagePath, alt: 'Imagen' }],
      }] : [];
      response.writeHead(200, {
        'content-type': 'application/json',
        'content-range': rows.length ? '0-0/1' : '*/0',
      }).end(JSON.stringify(rows));
      return;
    }
    if (request.url.includes('/storage/v1/object/blog-covers/')) {
      response.writeHead(published ? 200 : 404, { 'content-type': 'image/png' }).end('imagen');
      return;
    }
    response.writeHead(404).end();
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => { api.closeAllConnections(); api.close(); });

  const portReservation = createTcpServer();
  portReservation.listen(0, '127.0.0.1');
  await once(portReservation, 'listening');
  const port = portReservation.address().port;
  await new Promise((resolve) => portReservation.close(resolve));

  const astro = spawn(process.execPath, [join('node_modules', 'astro', 'astro.js'), 'dev', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PUBLIC_SUPABASE_URL: `http://127.0.0.1:${api.address().port}`,
      PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
      ASTRO_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  astro.stdout.on('data', (data) => { output += data; });
  astro.stderr.on('data', (data) => { output += data; });
  t.after(() => astro.kill());
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (astro.exitCode !== null) break;
    try { if ((await fetch(`${base}/about`)).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.ok(ready, `El servidor de pruebas no inició: ${output}`);

  const get = (path) => fetch(`${base}${path}`);
  const editor = await (await get('/admin/resena-formulario')).text();
  assert.match(editor, /name="series"/);
  assert.match(editor, /data-preview-series/);
  assert.doesNotMatch(await (await get('/')).text(), /Una reseña/);
  published = true;
  await t.test('sirve las portadas e imágenes de contexto con y sin prefijo covers', async () => {
    const blog = await (await get('/blog')).text();
    assert.ok(blog.includes(`/api/review-image/${imagePath}`));
    const review = await (await get('/posts/una-resena')).text();
    assert.equal(review.split(`/api/review-image/${imagePath}`).length - 1, 2);
    for (const path of [filename, imagePath]) {
      const image = await get(`/api/review-image/${path}`);
      assert.equal(image.status, 200, path);
      assert.equal(image.headers.get('content-type'), 'image/png');
      assert.equal(await image.text(), 'imagen');
    }
    assert.equal((await get(`/api/review-image/covers/covers/${filename}`)).status, 404);
    assert.equal((await get('/api/review-image/covers/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png')).status, 404);
    published = false;
    for (const path of [filename, imagePath]) {
      assert.equal((await get(`/api/review-image/${path}`)).status, 404);
    }
    published = true;
  });
  for (const path of ['/', '/blog', '/archivo', '/autores', '/buscar', '/estadisticas', '/lecturas/2025', '/tags/Fantas%C3%ADa', '/posts/una-resena', '/rss.xml']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('cache-control'), 'no-store', path);
    const body = await response.text();
    if (path === '/estadisticas') {
      assert.doesNotMatch(body, /Una reseña/);
      assert.match(body, /2024/);
      assert.match(body, /Fantasía/);
    } else {
      assert.match(body, /Una reseña/, path);
    }
    if (['/', '/blog', '/lecturas/2025', '/tags/Fantas%C3%ADa'].includes(path)) {
      assert.match(body, /<time datetime="2024-12-31"[^>]*>31 dic 2024<\/time>/, path);
      assert.doesNotMatch(body, /<time datetime="2025-01-18/, path);
    }
    if (path === '/posts/una-resena') {
      assert.match(body, /<dt[^>]*>Finalización<\/dt><dd[^>]*>31 de diciembre de 2024<\/dd>/);
    }
  }

  rating = 3.5;
  const halfRatingPage = await (await get('/posts/una-resena')).text();
  assert.match(halfRatingPage, /3\.5 de 5/);
  assert.equal((halfRatingPage.match(/class="filled"[^>]*>★/g) || []).length, 3);
  assert.equal((halfRatingPage.match(/class="half"[^>]*>★/g) || []).length, 1);
  assert.match(halfRatingPage, /class="half-fill"/);
  assert.match(halfRatingPage, /Serie: La saga/);
  const blogPage = await (await get('/blog')).text();
  assert.match(blogPage, /Serie: La saga/);
  assert.match(blogPage, /data-review-title="Una reseña"/);
  assert.match(blogPage, /data-review-author="Autora"/);
  assert.match(blogPage, /reviews-list-view/);
  assert.doesNotMatch(blogPage, /data-reviews-view=/);
  readEnd = null;
  assert.doesNotMatch(await (await get('/blog')).text(), /<time\b/);
  readEnd = '2024-12-31';
  series = null;
  assert.doesNotMatch(await (await get('/posts/una-resena')).text(), /Serie:/);
  assert.doesNotMatch(await (await get('/blog')).text(), /Serie:/);

  title = 'Título actualizado';
  assert.match(await (await get('/posts/una-resena')).text(), /Título actualizado/);
  published = false;
  assert.doesNotMatch(await (await get('/')).text(), /Título actualizado/);
  for (const path of ['/posts/una-resena', '/lecturas/2025', '/tags/Fantas%C3%ADa', `/api/review-image/${filename}`, `/api/review-image/${imagePath}`]) {
    assert.equal((await get(path)).status, 404, path);
  }
  unavailable = true;
  assert.equal((await get('/blog')).status, 500);
});
