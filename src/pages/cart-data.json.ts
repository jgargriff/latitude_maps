// /cart-data.json: names, photos, prices and stock for everything that's
// published, rebuilt every time you publish. The cart uses it to show
// up-to-date names and prices. (Checkout never trusts it: the server looks
// prices up again in Sanity.)
import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/sanity/catalog';
import { hasImage, imageUrl } from '../lib/sanity/image';
import { freeShippingThreshold } from '../lib/shipping';
import type { SanityPhoto } from '../lib/sanity/types';
import type { CartData, CartDataItem } from '../lib/cartTypes';

const thumb = (photo?: SanityPhoto | null) => (hasImage(photo) ? imageUrl(photo, 240, 4 / 5) : null);

export const GET: APIRoute = async () => {
  const { products, bundles, settings } = await getCatalog();
  const items: Record<string, CartDataItem> = {};

  for (const p of products) {
    items[p._id] = {
      id: p._id,
      type: 'product',
      name: p.name,
      url: `/products/${p.slug}`,
      image: thumb(p.photos?.[0]),
      imageAlt: p.photos?.[0]?.alt ?? p.name,
      price: p.price,
      inStock: p.inStock !== false,
      variants: (p.variants ?? []).map((v) => ({
        key: v._key,
        name: v.name,
        price: v.price,
        inStock: v.inStock !== false,
      })),
    };
  }
  for (const b of bundles) {
    items[b._id] = {
      id: b._id,
      type: 'bundle',
      name: b.name,
      url: `/products/${b.slug}`,
      image: thumb(b.photos?.[0]),
      imageAlt: b.photos?.[0]?.alt ?? b.name,
      price: b.price,
      inStock: b.inStock !== false,
      variants: [],
    };
  }

  const suggestion = settings?.cartSuggestion && items[settings.cartSuggestion] ? settings.cartSuggestion : null;
  const data: CartData = { items, suggestion, freeShippingOver: freeShippingThreshold(settings) };

  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
