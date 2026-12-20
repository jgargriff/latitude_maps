// robots.txt tells search engines what they may visit.
// On the real domain: everything except the Studio and cart, plus the sitemap.
// On the vercel.app test address: nothing, so it doesn't compete with Shopify.
import type { APIRoute } from 'astro';
import { isLiveSite } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const body = isLiveSite(site)
    ? ['User-agent: *', 'Disallow: /studio', 'Disallow: /cart', '', `Sitemap: ${new URL('/sitemap.xml', site).href}`]
    : ['User-agent: *', 'Disallow: /'];
  return new Response(`${body.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
