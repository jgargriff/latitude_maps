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
