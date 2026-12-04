import { getPosts, publicReviewsClient } from '../../../utils/posts.js';
import {
  isReviewImageFilename,
  publishedImageResponse,
} from '../../../utils/published-image.js';

export async function GET({ params }) {
  const requestedPath = Array.isArray(params.filename)
    ? params.filename.join('/')
    : params.filename;
  const filename = requestedPath?.startsWith('covers/')
    ? requestedPath.slice('covers/'.length)
    : requestedPath;
  if (!isReviewImageFilename(filename)) {
    return new Response('Imagen no encontrada', {
      status: 404,
    });
  }
  const { allPosts } = await getPosts();
  return publishedImageResponse(
    filename,
    allPosts,
    publicReviewsClient()
  );
}
