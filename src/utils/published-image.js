const imageTypes = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export function isReviewImageFilename(filename) {
  return typeof filename === 'string' && /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename);
}

export async function publishedImageResponse(filename, posts, client) {
  if (!isReviewImageFilename(filename)) return new Response('Imagen no encontrada', { status: 404 });
  const path = `covers/${filename}`;
  const published = posts.some((post) =>
    post.frontmatter.coverPath === path ||
    (Array.isArray(post.contextImages) && post.contextImages.some((image) => image?.path === path))
  );
  if (!published) return new Response('Imagen no encontrada', { status: 404 });

  const { data, error } = await client.storage.from('blog-covers').download(path);
  if (error) {
    if ([400, 403, 404].includes(Number(error.status))) return new Response('Imagen no encontrada', { status: 404 });
    throw new Error('No se pudo descargar la imagen de la reseña.', { cause: error });
  }
  if (!data) throw new Error('La descarga de la imagen devolvió una respuesta inválida.');
  const extension = filename.split('.').pop();
  return new Response(data, {
    headers: {
      'Content-Type': imageTypes[extension],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}
