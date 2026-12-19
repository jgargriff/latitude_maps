// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';

// Read .env (locally) or Vercel's environment variables.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://latitudemaps.com',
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
