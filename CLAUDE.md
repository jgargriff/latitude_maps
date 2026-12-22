# Latitude Maps — website

## What this is
E-commerce site for Latitude Maps, a small business selling 3D printed topographic relief maps (US states, countries, national parks, peaks, and soon city maps) plus small gifts like magnets. Replacing a Shopify store at latitudemaps.com. One owner, non-developer, adds products himself.

## Stack
- Astro (TypeScript), deployed on Vercel
- Sanity as the CMS for products, categories, bundles, blog posts and videos (Sanity Studio embedded at /studio)
- Stripe Checkout for payments (cards, Apple Pay, Google Pay, Link), Stripe Tax for sales tax, Stripe shipping rates
- Newsletter: provider TBD (Kit, Beehiiv or Buttondown) — keep the signup behind one small adapter
- Analytics: Plausible (traffic) + PostHog (funnels, events)

## Rules
- Mobile-first. Every page must work well at 375px wide and on desktop.
- Never put secret keys in code. Use environment variables (.env locally, Vercel settings in production) and keep .env out of git.
- Never trust prices from the browser: the server looks up prices from Sanity/Stripe when creating a checkout.
- Keep it simple: no custom user accounts, no custom card forms. Stripe hosts checkout.
- Images: use Astro image optimization; product photos are large, keep pages fast.
- Accessibility: alt text on every image, real buttons and links, good contrast.
- Small commits with clear messages. Explain changes in plain language for a non-developer.

## Brand
- Feel: outdoorsy, crafted, calm. Inspired by eastofnowhere.co (big lifestyle hero, category tiles, trust bar) and muir-way.com (shop by region/type, wholesale link, gives-back story).
- Light warm background, dark ink text, one earthy accent color. Serif headings, clean sans body.

## Catalog
Categories: US States, Countries, National Parks, Peaks & Trails, Cities (coming), Gifts.
Current prices range $10 (magnet) to $150 (large maps). Bundles are sold as their own products.

## Design system (built)
- All colors, fonts and spacing live in `src/styles/global.css` (`@theme`). Use the tokens (bg-paper, text-ink, border-accent, text-accent-text, max-w-site, py-section, min-h-tap), not raw hex values.
- Colors: paper #f5f1ea background, ink #2b2e30 text/buttons (logo charcoal), bronze accent #a3845a for rings and rules only; use accent-text #7d6038 for bronze text. Glacier #d9ebf3 (logo blue) only on charcoal.
- Fonts: Newsreader (serif headings), Inter (body). Small uppercase labels use the `.eyebrow` class.
- Logo: `src/components/Logo.astro` (globe redrawn as SVG from `docs/brand/Logo1.png`).
- Photos: `src/assets/products/`, with alt text in `src/data/photos.ts`. Always render with Astro `<Image>`/`<Picture>`.

## Sanity (built)
- Project `mkalbu2u`, dataset `production`. Studio embedded at /studio via @sanity/astro (static output, hash routing: URLs look like /studio#/structure).
- Schemas in `sanity/schemaTypes/` (product, category, bundle, blockContent). Studio menu in `sanity/structure.ts`.
- Document IDs are stable: `category-us-states`, `product-colorado`, etc. Slugs match old Shopify handles (e.g. `colorado-3d-printed-topographic-map`) so /products/<slug> keeps old links working.
- Starter catalog is created from the Studio's "Get started" tab (`sanity/tools/StarterCatalogTool.tsx`, data in `sanity/seed/starterCatalog.ts`) using the owner's login, not a token.
- `scripts/import-shopify.mjs` fills descriptions/photos/options from a Shopify CSV. Dry run by default; `--write` saves drafts. Uses SANITY_API_WRITE_TOKEN from local .env only.
- Shopify also has Vietnam and UK maps that weren't added (owner's list didn't include them).

## Shop (built)
- All catalog data comes from `getCatalog()` in `src/lib/sanity/catalog.ts`: one GROQ query per build, published perspective only. Build fails loudly if Sanity is unreachable (Vercel keeps the last good deploy).
- Pages: /shop (client-side filter/sort/search), /shop/[category], /products/[slug] (products AND bundles share this, slugs must be unique).
- Sanity photos render through `SanityImage.astro` using Sanity's image CDN (responsive srcset, auto WebP/AVIF, hotspot crops), not Astro's image service. Local brand photos in src/assets still use Astro `<Image>`.
- Offline testing: `SANITY_FIXTURES=1 npm run build` uses `scripts/fixtures/catalog-sample.json` (3 real products + SAMPLE test items). Never used on Vercel.
- Addresses have no trailing slash and no .html (`trailingSlash: 'never'`, `build.format: 'file'`, Vercel `cleanUrls`). Use `cleanPath()` from `src/lib/site.ts` when reading Astro.url.pathname.
- Site URL: `PUBLIC_SITE_URL` env, else Vercel production URL. Pages are noindex and robots.txt disallows all unless the host is latitudemaps.com. On launch day set PUBLIC_SITE_URL=https://latitudemaps.com in Vercel.
- SEO: titles/descriptions/OG images in BaseLayout props; Product + BreadcrumbList JSON-LD in `src/lib/seo.ts`; `/sitemap.xml` and `/robots.txt` are endpoints in src/pages.
- Old Shopify paths (/collections/..., /pages/..., /policies/...) redirect in `vercel.json`.
- Rebuild on publish: Sanity webhook → Vercel deploy hook (main branch).

## Cart & checkout (built)
- Astro `output: 'static'` + `@astrojs/vercel` adapter. Only `/api/checkout`, `/api/stripe-webhook` and `/order/thank-you` run on the server (`prerender = false`). Redirects stay in `vercel.json`.
- Cart lives in localStorage (`latitude-cart-v1`): only id, option key, quantity. Names/prices for display come from `/cart-data.json` (built from Sanity on each publish). Code: `src/scripts/cart.ts` (state) and `src/scripts/cart-ui.ts` (drawer, /cart page, header count). Markup: `CartView.astro`, `CartDrawer.astro`.
- `/api/checkout` ignores any price from the browser: `parseCartRequest` + `buildCheckout` in `src/lib/server/checkout.ts` fetch live prices/stock from Sanity. Stripe Checkout: automatic tax, US-only shipping, promo codes, tax_code txcd_99999999 on items and txcd_92010001 on shipping, payment methods from the Stripe dashboard.
- Shipping rules come from the `siteSettings` singleton in Sanity (default $15 flat, free at $100+); defaults in `src/lib/shipping.ts` until it's published. Cart suggestion also lives in Site settings.
- Webhook verifies the Stripe signature, then writes an `order` document with `_id` `orders.<sessionId>`. The `orders.` path keeps orders private in the public dataset. Needs SANITY_API_WRITE_TOKEN in Vercel. Receipts and sale notifications are Stripe dashboard email settings.
- Refunds: the webhook also handles `charge.refunded` and sets the order's status to "partially refunded" or "refunded" with amount and date (`recordRefund` in `src/lib/server/orders.ts`). The Stripe event destination must include `charge.refunded`.
- Env vars (Vercel): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, SANITY_API_WRITE_TOKEN. The owner's Sanity token expires every 30 days; when orders stop appearing in the Studio, check that first.
- The Sanity → Vercel rebuild webhook filter should include "siteSettings".

## Field Notes & newsletter (built)
- Sanity `post` schema (title, slug, publishedAt, coverImage, excerpt, body of type `postBody`, tags, relatedProducts). `postBody` = rich text + `postImage` + `videoEmbed` (YouTube/Vimeo via `src/lib/video.ts`, youtube-nocookie) + `productCallout`.
- Posts load with `getCatalog()` (`posts`). Rendering in `src/lib/sanity/postBody.ts`; styles `.post-body`, `.post-figure`, `.post-product` in global.css.
- Pages: /field-notes (tag chips filter client-side, ?tag=), /field-notes/[slug] (BlogPosting JSON-LD, Shop the story, newsletter card, older/newer), /field-notes/rss.xml (@astrojs/rss). Posts are in the sitemap.
- Newsletter: every `NewsletterSignup` (variants section/footer/card) posts to `/api/newsletter` (server). Required consent checkbox, honeypot `website` field and a 1.5s too-fast check. Provider adapter in `src/lib/server/newsletter.ts` (Kit v4: create subscriber as inactive, then add to form → Kit sends its confirmation email). Env: NEWSLETTER_PROVIDER=kit, NEWSLETTER_API_KEY, NEWSLETTER_LIST_ID (form ID), optional NEWSLETTER_DOUBLE_OPT_IN=false.
- Owner is on Kit's free Newsletter plan; cancel any Creator trial rather than letting it lapse.
- Sanity → Vercel rebuild webhook filter must include "post".

## Videos (built)
- Sanity `socialPost` ("Video" in the Studio): platform (youtube/tiktok/instagram), url, title, caption, publishedAt (date), featured, coverImage (optional; YouTube thumbnails are automatic), relatedProducts (max 3).
- Link parsing in `src/lib/social.ts` (`parseSocialUrl`, `socialUrlProblem` used by Studio validation). TikTok needs the full /video/<id> link (short vm.tiktok.com links can't be resolved). Unplayable links are dropped from the catalog.
- `VideoCard.astro`: cover + play button; the YouTube (nocookie) / TikTok player v1 / Instagram embed iframe is only created on tap. "Shop this map" links per related product.
- /videos: newest featured (or newest) at top, grid with platform chips. Homepage "Follow along": 3 newest, swipe row on phones.
- Sanity → Vercel rebuild webhook filter must include "socialPost".
- Social profiles (in `src/config/site.ts`): instagram.com/latitudemaps, tiktok.com/@latitudemaps, youtube.com/@LatitudeMaps. Same phone videos on all three; owner plans to expand in 2027. Nevada and Arizona videos are the most popular (Nevada is the first featured test).

## Wholesale (built)
- /wholesale: audiences, reasons, terms, FAQ, inquiry form. Words in `src/config/wholesale.ts`; terms (discount %, opening/reorder minimums, payment terms, lead time) in Site settings → Wholesale tab, defaults in `src/lib/wholesale.ts`.
- Products: optional `wholesalePrice` (product and each variant) and product-level `sku`. Empty wholesale price = price × (1 − discount). Wholesale prices are NOT in the public catalog query, but the dataset is public, so they're readable via the API (told the owner; fix later = private dataset + read token).
- Inquiry form → `/api/wholesale-inquiry` (server): honeypot `fax`, 3s too-fast check, emails via Resend REST (`RESEND_API_KEY`, `WHOLESALE_NOTIFY_EMAIL`, optional `WHOLESALE_FROM_EMAIL`, default onboarding@resend.dev) and saves `inquiry` doc `inquiries.<uuid>` (private, liveEdit, only status/notes editable). Succeeds if either works. Code in `src/lib/server/wholesale.ts`.
- /wholesale/line-sheet (server, noindex): password from `WHOLESALE_LINE_SHEET_PASSWORD`; HttpOnly cookie `lm_line_sheet` = HMAC of the password (path /wholesale, 30 days; changing the password signs everyone out). Live Sanity query per visit. /wholesale/line-sheet.pdf built with pdf-lib in `src/lib/server/lineSheetPdf.ts` (Sanity thumbnails as JPEG).
- Owner guide: `docs/wholesale.md` (Resend setup, Stripe Invoicing with net terms, resale certificates + Stripe customer tax status Exempt).

## Owner requests to remember
- At the end of the project, write a plain-language handbook (as a doc for the owner): where everything lives (GitHub, Vercel, Sanity, Stripe, newsletter, analytics), how and why the pieces connect, how to do common jobs (add a product, change shipping, renew the Sanity token, switch Stripe to live, point latitudemaps.com here), and ideas for future updates.
- Testing notes: Stripe Tax registration still to set up and test (owner will do it from California).
- Launch checklist additions: Nevada and Arizona products (with new photos) must be added before launch; owner won't launch until they're up. Verify latitudemaps.com in Resend and set WHOLESALE_FROM_EMAIL. Change Kit's "after confirming, redirect to" to https://latitudemaps.com/newsletter/confirmed; set Kit's From address to an @latitudemaps.com email and verify the domain in Kit. Owner plans a test Field Note later.

## Ideas saved for later (from owner's inspiration screenshots)
- Dropdown menus from the header (e.g. Shop by Region / Shop by Type); expandable sections in the mobile menu.
- Homepage cards with short silent looping product videos (muted, autoplay, still photo until videos exist).
- "Popular searches" row of text links above the category circles.
