// sitemap.xml: the list of every page, for search engines.
// Rebuilt automatically whenever the site rebuilds.
import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/sanity/catalog';

const staticPages = [
  '/',
  '/shop',
  '/field-notes',
  '/videos',
  '/wholesale',
  '/about',
  '/contact',
  '/faq',
  '/shipping-returns',
  '/privacy',
  '/terms',
];

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const { categories, products, bundles, posts } = await getCatalog();
  const entries: { path: string; lastmod?: string }[] = [
    ...staticPages.map((path) => ({ path })),
    ...categories.map((c) => ({ path: `/shop/${c.slug}`, lastmod: c._updatedAt })),
    ...[...products, ...bundles].map((p) => ({ path: `/products/${p.slug}`, lastmod: p._updatedAt })),
    ...posts.map((p) => ({ path: `/field-notes/${p.slug}`, lastmod: p._updatedAt ?? p.publishedAt })),
  ];

  const urls = entries
    .map(({ path, lastmod }) => {
      const loc = escape(new URL(path, site).href);
      return `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
