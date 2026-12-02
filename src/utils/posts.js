import { createPublicReviewsClient, fetchPublishedReviews } from './published-reviews.js';

export function publicReviewsClient() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
  return createPublicReviewsClient(url, key);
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
