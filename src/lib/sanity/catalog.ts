// Loads every published category, product and bundle from Sanity, once per
// build, and shares it with every page.
//
// The site is built ahead of time, so this runs on Vercel when the site
// rebuilds (for example after you publish in Sanity). Drafts are never
// included. If Sanity can't be reached, the build stops with an error and
// Vercel keeps showing the last good version of the site.
import { sanityClient } from 'sanity:client';
import type { Bundle, Catalog, Product } from './types';
import { parseSocialUrl } from '../social';

const photo = `{ _key, alt, crop, hotspot, asset->{ _id, metadata { lqip, dimensions } } }`;

const CATALOG_QUERY = /* groq */ `{
  "categories": *[_type == "category" && defined(slug.current)] | order(sortOrder asc, name asc) {
    _id, _updatedAt, name, "slug": slug.current, description, comingSoon, sortOrder,
    heroImage ${photo}
  },
  "products": *[_type == "product" && defined(slug.current)] | order(sortOrder asc, name asc) {
    _id, _type, _createdAt, _updatedAt, name, "slug": slug.current,
    "category": category->{ _id, name, "slug": slug.current },
    price, compareAtPrice, inStock, featured, sortOrder,
    "photos": photos[] ${photo},
    shortDescription, description, dimensions, materials,
    variants[] { _key, name, price, compareAtPrice, inStock, sku }
  },
  "bundles": *[_type == "bundle" && defined(slug.current)] | order(sortOrder asc, name asc) {
    _id, _type, _createdAt, _updatedAt, name, "slug": slug.current, price, inStock, sortOrder,
    "photos": photos[] ${photo},
    description,
    "products": products[]->{ _id, name, "slug": slug.current, price, inStock,
      "photos": photos[] ${photo}, variants[] { price } }
  },
  "posts": *[_type == "post" && defined(slug.current) && defined(publishedAt)] | order(publishedAt desc) {
    _id, _updatedAt, title, "slug": slug.current, publishedAt, excerpt, tags,
    coverImage ${photo},
    "relatedProductIds": relatedProducts[]._ref,
    body[] {
      ...,
      _type == "postImage" => { ..., asset->{ _id, metadata { lqip, dimensions } } },
      _type == "productCallout" => { _key, _type, note, "productId": product._ref }
    }
  },
  "socialPosts": *[_type == "socialPost" && defined(url) && defined(platform)] | order(publishedAt desc, _createdAt desc) {
    _id, platform, url, title, caption, publishedAt, featured,
    coverImage ${photo},
    "relatedProductIds": relatedProducts[]._ref
  },
  "settings": *[_id == "siteSettings"][0] {
    "cartSuggestion": cartSuggestion._ref,
    shippingName, shippingRate, freeShippingOver, deliveryMinDays, deliveryMaxDays,
    wholesaleDiscount, wholesaleOpeningMinimum, wholesaleReorderMinimum, wholesalePaymentTerms, wholesaleLeadTime
  }
}`;

let catalogPromise: Promise<Catalog> | undefined;

async function loadCatalog(): Promise<Catalog> {
  // For testing without internet access: SANITY_FIXTURES=1 npm run build
  // uses a saved sample instead of asking Sanity.
  if (process.env.SANITY_FIXTURES === '1') {
    const { default: sample } = await import('../../../scripts/fixtures/catalog-sample.json');
    const fixture = sample as unknown as Catalog;
    return { ...fixture, settings: fixture.settings ?? null, posts: fixture.posts ?? [], socialPosts: (fixture.socialPosts ?? []).filter((v) => parseSocialUrl(v.url)?.platform === v.platform) };
  }

  const data = await sanityClient.fetch<Catalog>(CATALOG_QUERY, {}, { perspective: 'published' });
  const catalog: Catalog = {
    categories: data.categories ?? [],
    products: (data.products ?? []).filter((p) => typeof p.price === 'number'),
    bundles: (data.bundles ?? []).filter((b) => typeof b.price === 'number'),
    settings: data.settings ?? null,
    posts: data.posts ?? [],
    // Leave out any whose link can't be played (the Studio warns about these).
    socialPosts: (data.socialPosts ?? []).filter((v) => parseSocialUrl(v.url)?.platform === v.platform),
  };

  // Products and bundles share /products/<slug>, so two can't use the same one.
  const seen = new Set<string>();
  for (const item of [...catalog.products, ...catalog.bundles]) {
    if (seen.has(item.slug)) {
      throw new Error(
        `Two published items use the web address "${item.slug}". Change one of them in the Studio so each is unique.`,
      );
    }
    seen.add(item.slug);
  }
  const postSlugs = new Set<string>();
  for (const post of catalog.posts) {
    if (postSlugs.has(post.slug)) {
      throw new Error(`Two Field Notes use the web address "${post.slug}". Change one of them in the Studio.`);
    }
    postSlugs.add(post.slug);
  }
  return catalog;
}

/** All published content. Fetched once per build. */
export function getCatalog(): Promise<Catalog> {
  catalogPromise ??= loadCatalog();
  return catalogPromise;
}

// ── Small helpers used across pages ─────────────────────────────────────────

/** The lowest price a product can be bought for (its own price or any option). */
export function lowestPrice(item: { price: number; variants?: { price: number }[] | null }): number {
  const prices = [item.price, ...(item.variants ?? []).map((v) => v.price)].filter(
    (p): p is number => typeof p === 'number',
  );
  return Math.min(...prices);
}

/** True when the product has options with different prices ("From $"). */
export function hasPriceRange(item: { price: number; variants?: { price: number }[] | null }): boolean {
  const prices = new Set([item.price, ...(item.variants ?? []).map((v) => v.price)]);
  return (item.variants?.length ?? 0) > 0 && prices.size > 1;
}

/** Can anything about this product be bought right now? */
export function isAvailable(item: Product | Bundle): boolean {
  if (item.inStock === false) return false;
  if (item._type === 'product' && item.variants?.length) return item.variants.some((v) => v.inStock !== false);
  return true;
}

/** Featured first, then by sort order, then name. */
export function byFeatured<T extends { featured?: boolean; sortOrder?: number; name: string }>(a: T, b: T) {
  return (
    Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
    (a.sortOrder ?? 100) - (b.sortOrder ?? 100) ||
    a.name.localeCompare(b.name)
  );
}
