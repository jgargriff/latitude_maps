// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import vercel from '@astrojs/vercel';

// Read .env (locally) or Vercel's environment variables.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// The site's public address, used for links in search results, link previews and
// the sitemap. Set PUBLIC_SITE_URL=https://latitudemaps.com in Vercel on launch day.
// Until then it uses the Vercel address, and pages ask Google not to index them.
const siteUrl =
  env.PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://latitude-maps.vercel.app';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: siteUrl,
  // Addresses without a slash at the end, like Shopify: /products/colorado-3d-printed-topographic-map
  trailingSlash: 'never',
  build: { format: 'file' },
  // Pages are built ahead of time, except the few that must run on the server
  // (checkout, Stripe webhook, thank-you page). Those say `prerender = false`.
  output: 'static',
  adapter: vercel(),
  integrations: [
    sanity({
      // Not secret: these identify the Sanity project, like a street address.
      projectId: env.PUBLIC_SANITY_PROJECT_ID || 'mkalbu2u',
      dataset: env.PUBLIC_SANITY_DATASET || 'production',
      apiVersion: env.PUBLIC_SANITY_API_VERSION || '2026-12-01',
      // The site is built ahead of time, so always ask Sanity for the freshest content.
      useCdn: false,
      // The Studio (editing screen) lives at latitudemaps.com/studio
      studioBasePath: '/studio',
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
