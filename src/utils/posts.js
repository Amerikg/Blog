import { createPublicReviewsClient, fetchPublishedReviews } from './published-reviews.js';

export function publicReviewsClient() {
  return createPublicReviewsClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}

export async function getPosts() {
  const allPosts = await fetchPublishedReviews(publicReviewsClient());
  const allYears = [...new Set(
    allPosts.map((post) => new Date(post.frontmatter.pubDate).getUTCFullYear())
  )].sort((a, b) => b - a);
  const allTags = [...new Set(allPosts.flatMap((post) => post.frontmatter.tags))]
    .sort((a, b) => a.localeCompare(b, 'es'));
  return { allPosts, allYears, allTags };
}
