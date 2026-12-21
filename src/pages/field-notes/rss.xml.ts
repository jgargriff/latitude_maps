// /field-notes/rss.xml: the RSS feed, so people (and tools like Kit's
// RSS-to-email) can follow new Field Notes automatically.
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { siteName } from '../../config/site';
import { getCatalog } from '../../lib/sanity/catalog';
import { hasImage, imageUrl } from '../../lib/sanity/image';

export const GET: APIRoute = async ({ site }) => {
  const { posts } = await getCatalog();
  const origin = site ?? new URL('https://latitude-maps.vercel.app');

  return rss({
    title: `${siteName} · Field Notes`,
    description: 'Stories, trips and behind-the-scenes posts from the Latitude Maps workshop.',
    site: origin,
    trailingSlash: false,
    items: posts.map((post) => {
      const cover = hasImage(post.coverImage) ? imageUrl(post.coverImage, 1200) : undefined;
      return {
        title: post.title,
        link: `/field-notes/${post.slug}`,
        pubDate: new Date(post.publishedAt),
        description: post.excerpt ?? '',
        categories: post.tags ?? [],
        ...(cover ? { enclosure: { url: cover, length: 0, type: 'image/jpeg' } } : {}),
      };
    }),
    customData: '<language>en-us</language>',
  });
};
