import rss from '@astrojs/rss';
import { getPosts } from '../utils/posts.js';

export async function GET(context) {
  const { allPosts } = await getPosts();
  return rss({
    title: "Amerik's Reading Corner",
    description: 'Reseñas, recomendaciones y reflexiones sobre libros.',
    site: context.site,
    items: allPosts.map((post) => ({
      title: post.frontmatter.title,
      pubDate: new Date(post.frontmatter.pubDate),
      description: post.frontmatter.description,
      link: post.url,
    })),
    customData: `<language>es-MX</language>`,
  });
}