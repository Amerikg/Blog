import assert from 'node:assert/strict';
import test from 'node:test';
import { publishedImageResponse } from '../src/utils/published-image.js';

const filename = '12345678-1234-1234-1234-123456789abc.png';
const path = `covers/${filename}`;
const post = { frontmatter: { coverPath: path }, contextImages: [] };

function client(result) {
  return {
    storage: {
      from(bucket) {
        assert.equal(bucket, 'blog-covers');
        return { download(name) { assert.equal(name, path); return result; } };
      },
    },
  };
}

test('entrega imágenes asociadas a reseñas publicadas sin almacenamiento en caché', async () => {
  const storage = client({ data: new Blob(['imagen']), error: null });
  for (const published of [[post], [{ frontmatter: {}, contextImages: [{ path }] }]]) {
    const response = await publishedImageResponse(filename, published, storage);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/png');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await response.text(), 'imagen');
  }
});

test('rechaza rutas inválidas y archivos no asociados a una reseña publicada', async () => {
  assert.equal((await publishedImageResponse('../secreto.png', [post], null)).status, 404);
  assert.equal((await publishedImageResponse(filename, [], null)).status, 404);
  const denied = client({ data: null, error: { status: 403 } });
  assert.equal((await publishedImageResponse(filename, [post], denied)).status, 404);
});

test('no oculta fallos de conexión al almacenamiento', async () => {
  await assert.rejects(publishedImageResponse(filename, [post], client({ data: null, error: { status: 500 } })), /descargar/);
});
