import test from 'node:test';
import assert from 'node:assert/strict';
import { getOpenLibraryCover, importBookCover } from '../src/scripts/import-book-covers.js';

const book = { id: 'book-1', title: 'El jardín', book_author: 'Ana García' };
const cover = 'https://covers.openlibrary.org/b/id/42-L.jpg?default=false';

function searchResponse(docs) {
  return new Response(JSON.stringify({ docs }), { status: 200 });
}

function mockSupabase({ found = true, changed = false } = {}) {
  const calls = [];
  return {
    calls,
    from(table) {
      calls.push(['from', table]);
      let updating = false;
      return {
        select(value) { calls.push(['select', value]); return this; },
        is(column, value) { calls.push(['is', column, value]); return this; },
        update(value) { updating = true; calls.push(['update', value]); return this; },
        eq(column, value) { calls.push(['eq', column, value]); return this; },
        async maybeSingle() {
          return { data: updating ? (changed ? null : { id: book.id }) : (found ? book : null), error: null };
        },
      };
    },
  };
}

test('elige una coincidencia de título y autor con portada grande', async () => {
  const fetcher = async (url, options) => {
    assert.equal(url.origin, 'https://openlibrary.org');
    assert.equal(url.searchParams.get('title'), book.title);
    assert.equal(url.searchParams.get('author'), book.book_author);
    assert.ok(options.headers['User-Agent']);
    return searchResponse([
      { title: book.title, author_name: ['Otra autora'], cover_i: 3 },
      { title: 'Otro libro', author_name: [book.book_author], cover_i: 4 },
      { title: 'El jardin', author_name: ['Ana Garcia'], cover_i: 42 },
    ]);
  };
  assert.equal(await getOpenLibraryCover(book.title, book.book_author, fetcher), cover);
});

test('omite resultados sin coincidencia o portada e informa errores de búsqueda', async () => {
  assert.equal(await getOpenLibraryCover(book.title, book.book_author, async () => searchResponse([
    { title: book.title, author_name: [book.book_author] },
    { title: book.title, author_name: [book.book_author], cover_i: -1 },
  ])), null);
  await assert.rejects(getOpenLibraryCover(book.title, book.book_author, async () =>
    new Response('', { status: 429 })), /HTTP 429/);
  await assert.rejects(getOpenLibraryCover(book.title, book.book_author, async () =>
    new Response('{}', { status: 200 })), /respuesta inválida/);
});

test('guarda solo el enlace y no reemplaza una portada concurrente', async () => {
  const fetcher = async () => searchResponse([{ title: book.title, author_name: [book.book_author], cover_i: 42 }]);
  const client = mockSupabase();
  assert.equal(await importBookCover(client, book.id, fetcher), true);
  assert.deepEqual(client.calls.find(([name]) => name === 'update')[1], { cover_url: cover });
  assert.equal(client.calls.filter(([name, column]) => name === 'is' && column === 'cover_url').length, 2);
  assert.equal(client.calls.filter(([name, column]) => name === 'is' && column === 'cover_path').length, 2);
  await assert.rejects(importBookCover(mockSupabase({ changed: true }), book.id, fetcher), /reseña cambió/);
});

test('no busca ni actualiza reseñas que ya tienen portada y no actualiza sin coincidencia', async () => {
  await assert.rejects(importBookCover(mockSupabase({ found: false }), book.id, () => {
    throw new Error('No debe buscar');
  }), /ya tiene portada/);
  const client = mockSupabase();
  assert.equal(await importBookCover(client, book.id, async () => searchResponse([])), false);
  assert.equal(client.calls.some(([name]) => name === 'update'), false);
});
