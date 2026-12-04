import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export async function getOpenLibraryCover(title, author, fetcher = fetch) {
  const search = new URL('https://openlibrary.org/search.json');
  search.search = new URLSearchParams({
    title,
    author,
    fields: 'title,author_name,cover_i',
    limit: '10',
  }).toString();

  const response = await fetcher(search, {
    headers: { 'User-Agent': "AmerikReadingCorner/1.0" },
  });
  if (!response.ok) throw new Error(`Open Library respondió con HTTP ${response.status}.`);
  const data = await response.json();
  if (!Array.isArray(data.docs)) throw new Error('Open Library devolvió una respuesta inválida.');
  const match = data.docs.find((item) =>
    typeof item.title === 'string' && normalize(item.title) === normalize(title) &&
    Array.isArray(item.author_name) && item.author_name.some((name) =>
      typeof name === 'string' && normalize(name) === normalize(author)
    ) &&
    Number.isSafeInteger(item.cover_i) && item.cover_i > 0
  );
  return match ? `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg?default=false` : null;
}

export async function importBookCover(supabase, id, fetcher = fetch) {
  const { data: book, error } = await supabase.from('blog_reviews')
    .select('id,title,book_author').eq('id', id)
    .is('cover_url', null).is('cover_path', null).maybeSingle();
  if (error) throw error;
  if (!book) throw new Error('La reseña no existe o ya tiene portada.');

  console.log(`Buscando: ${book.title} - ${book.book_author}`);
  const cover = await getOpenLibraryCover(book.title, book.book_author, fetcher);
  if (!cover) {
    console.log('No se encontró una portada con título y autor coincidentes.');
    return false;
  }

  const { data, error: updateError } = await supabase.from('blog_reviews')
    .update({ cover_url: cover }).eq('id', book.id)
    .is('cover_url', null).is('cover_path', null).select('id').maybeSingle();
  if (updateError) throw updateError;
  if (!data) throw new Error('La reseña cambió o ya no está disponible. No se reemplazó su portada.');
  console.log(`Portada guardada: ${book.title}`);
  return true;
}

async function main() {
  const id = process.argv[2];
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || process.argv.length !== 3) {
    throw new Error('Indica el UUID de una reseña: npm run covers -- UUID-DE-RESEÑA');
  }
  const url = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Configura PUBLIC_SUPABASE_URL (o SUPABASE_URL) y SUPABASE_SERVICE_ROLE_KEY en el entorno.');
  }
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  await importBookCover(supabase, id);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error('Falló la importación de la portada:', error);
    process.exitCode = 1;
  });
}
