import assert from 'node:assert/strict';
import test from 'node:test';
import { createPublicReviewsClient, fetchPublishedReviews } from '../src/utils/published-reviews.js';

function review(slug = 'post-1') {
  return {
    slug, title: 'Un libro', book_author: 'Una autora', series: 'Una saga', author: 'Amerik',
    description: 'Descripción', genre: 'Fantasía', tags: ['Fantasía'],
    published_on: '2025-01-18', rating: 4, tears: null, spice: null,
    read_start: null, read_end: null, page_count: null, cover_url: null,
    cover_path: null, cover_alt: '', body_markdown: 'Opinión',
    context_images: null, original_source: 'no debe incluirse',
  };
}

function mockClient(pages) {
  const ranges = [];
  return {
    ranges,
    rpc(name, parameters, options) {
      assert.equal(name, 'blog_published_reviews');
      assert.deepEqual(parameters, {});
      assert.deepEqual(options, { count: 'exact' });
      return {
        range(from, to) {
          ranges.push([from, to]);
          const page = pages.shift();
          return { then(resolve) { resolve(page); } };
        },
      };
    },
  };
}

test('adapta únicamente los campos necesarios para el sitio', async () => {
  const client = mockClient([{ data: [review()], error: null, count: 1 }]);
  const [post] = await fetchPublishedReviews(client);
  assert.equal(post.url, '/posts/post-1');
  assert.equal(post.frontmatter.bookAuthor, 'Una autora');
  assert.equal(post.frontmatter.series, 'Una saga');
  assert.equal(post.frontmatter.pubDate, '2025-01-18');
  assert.equal(post.bodyMarkdown, 'Opinión');
  assert.equal(JSON.stringify(post).includes('no debe incluirse'), false);
  assert.deepEqual(client.ranges, [[0, 999]]);
});

test('consulta todas las páginas y acepta una lista vacía', async () => {
  const first = Array.from({ length: 1000 }, (_, index) => review(`post-${index}`));
  const client = mockClient([{ data: first, error: null, count: 1001 }, { data: [review('post-1000')], error: null, count: 1001 }]);
  assert.equal((await fetchPublishedReviews(client)).length, 1001);
  assert.deepEqual(client.ranges, [[0, 999], [1000, 1999]]);
  assert.deepEqual(await fetchPublishedReviews(mockClient([{ data: [], error: null, count: 0 }])), []);
  const capped = mockClient([{ data: [review('a')], error: null, count: 2 }, { data: [review('b')], error: null, count: 2 }]);
  assert.equal((await fetchPublishedReviews(capped)).length, 2);
  assert.deepEqual(capped.ranges, [[0, 999], [1, 1000]]);
});

test('propaga errores y rechaza datos inválidos o rutas duplicadas', async () => {
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: null, error: new Error('conexión') }])), /No se pudieron consultar/);
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: null, error: null }])), /respuesta inválida/);
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: [review('../admin')], error: null, count: 1 }])), /datos inválidos/);
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: [{ ...review(), published_on: '2025-02-30' }], error: null, count: 1 }])), /datos inválidos/);
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: [review(), review()], error: null, count: 2 }])), /duplicada/);
  await assert.rejects(fetchPublishedReviews(mockClient([{ data: [], error: null, count: 2 }])), /todas/);
});

test('requiere configuración pública explícita', () => {
  assert.throws(() => createPublicReviewsClient('', ''), /Configura PUBLIC_SUPABASE_URL/);
});
