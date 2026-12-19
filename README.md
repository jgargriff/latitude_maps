# Latitude Maps

The website for Latitude Maps: 3D printed topographic relief maps. Built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com), hosted on Vercel.

## Running it on your computer

You need [Node.js](https://nodejs.org) version 22.23 or newer.

```sh
npm install        # once, to download the building blocks
npm run dev        # starts the site at http://localhost:4321
npm run build      # checks for errors and builds the final site
```

No internet access to Sanity? `SANITY_FIXTURES=1 npm run build` builds with a saved sample of products instead.

## Where things live

| What | Where |
| --- | --- |
| Pages (one file per page) | `src/pages/` |
| Header, footer and other pieces | `src/components/` |
| Menu items, social links, footer links | `src/config/site.ts` |
| Brand colors, fonts and spacing | `src/styles/global.css` |
| Reusable pieces (Button, ProductCard, CategoryTile…) | `src/components/` |
| Product photos | `src/assets/products/` |
| Photo alt text, categories, placeholder products | `src/data/` |
| Sanity schemas (what fields products have) and Studio setup | `sanity/`, `sanity.config.ts` |
| Images and files served as-is | `public/` |

## Editing products (Sanity Studio)

Products, categories and bundles are edited in Sanity Studio at **/studio** (for example `http://localhost:4321/studio` while running locally). Log in with your Sanity account. The first time, open the **Get started** tab and press **Create starter catalog**.

Importing from Shopify later: see the instructions at the top of `scripts/import-shopify.mjs`.

## Secret keys

Copy `.env.example` to `.env` and fill in the values. `.env` is never uploaded to GitHub. On Vercel, add the same names under Project → Settings → Environment Variables.
