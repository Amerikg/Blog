import { getPosts, publicReviewsClient } from '../../../utils/posts.js';
import { isReviewImageFilename, publishedImageResponse } from '../../../utils/published-image.js';

export async function GET({ params }) {
  if (!isReviewImageFilename(params.filename)) return new Response('Imagen no encontrada', { status: 404 });
  const { allPosts } = await getPosts();
  return publishedImageResponse(params.filename, allPosts, publicReviewsClient());
}
