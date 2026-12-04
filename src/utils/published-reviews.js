import { createClient } from '@supabase/supabase-js';

const pageSize = 1000;

export function createPublicReviewsClient(url, key) {
  if (!url || !key) {
    throw new Error('Configura PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY para cargar las reseñas publicadas.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function toPost(review) {
  if (!review || typeof review.slug !== 'string' ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(review.slug) || review.slug.length > 120 ||
      typeof review.title !== 'string' || !review.title.trim() ||
      typeof review.book_author !== 'string' || !review.book_author.trim() ||
      typeof review.published_on !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(review.published_on) ||
      Number.isNaN(Date.parse(review.published_on)) ||
      new Date(review.published_on).toISOString().slice(0, 10) !== review.published_on ||
      !Array.isArray(review.tags) || review.tags.some((tag) => typeof tag !== 'string')) {
    throw new Error('La consulta de reseñas publicadas devolvió datos inválidos.');
  }
  return {
    url: `/posts/${review.slug}`,
    frontmatter: {
      title: review.title,
      bookAuthor: review.book_author,
      series: review.series,
      author: review.author,
      description: review.description,
      genre: review.genre,
      tags: review.tags,
      pubDate: review.published_on,
      rating: review.rating,
      tears: review.tears,
      spice: review.spice,
      readStart: review.read_start,
      readEnd: review.read_end,
      pageCount: review.page_count,
      coverUrl: review.cover_url,
      coverPath: review.cover_path,
      coverAlt: review.cover_alt,
    },
    bodyMarkdown: review.body_markdown,
    contextImages: review.context_images,
  };
}

export async function fetchPublishedReviews(client) {
  const posts = [];
  const slugs = new Set();
  let total;
  for (let offset = 0; ; ) {
    const { data, error, count } = await client.rpc('blog_published_reviews', {}, { count: 'exact' }).range(offset, offset + pageSize - 1);
    if (error) throw new Error('No se pudieron consultar las reseñas publicadas.', { cause: error });
    if (!Array.isArray(data) || !Number.isInteger(count) || count < 0 ||
        (total !== undefined && count !== total)) {
      throw new Error('La consulta de reseñas publicadas devolvió una respuesta inválida o cambió durante la consulta.');
    }
    total = count;
    for (const review of data) {
      const post = toPost(review);
      if (slugs.has(post.url)) throw new Error(`La consulta devolvió una ruta de reseña duplicada: ${post.url}`);
      slugs.add(post.url);
      posts.push(post);
    }
    offset += data.length;
    if (offset === total) return posts;
    if (!data.length || offset > total) throw new Error('No se pudieron recuperar todas las reseñas publicadas.');
  }
}
