// Structured data (JSON-LD) that helps Google show price, stock and photos
// for products in search results.
import { siteName } from '../config/site';
import { isAvailable, lowestPrice } from './sanity/catalog';
import { hasImage, imageUrl } from './sanity/image';
import { richTextToPlain, truncate } from './sanity/portableText';
import type { Bundle, Product } from './sanity/types';

const availability = (inStock: boolean) =>
  inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';

export function productJsonLd(item: Product | Bundle, url: string) {
  const images = (item.photos ?? []).filter(hasImage).map((p) => imageUrl(p, 1200));
  const description =
    (item._type === 'product' ? item.shortDescription : undefined) ||
    truncate(richTextToPlain(item.description), 300) ||
    `3D printed topographic relief map of ${item.name}.`;

  const base = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.name,
    description,
    url,
    brand: { '@type': 'Brand', name: siteName },
    ...(images.length ? { image: images } : {}),
    ...(item._type === 'product' && item.category ? { category: item.category.name } : {}),
  };

  if (item._type === 'product' && item.variants?.length) {
    const prices = [item.price, ...item.variants.map((v) => v.price)];
    return {
      ...base,
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'USD',
        lowPrice: lowestPrice(item),
        highPrice: Math.max(...prices),
        offerCount: item.variants.length,
        availability: availability(isAvailable(item)),
        offers: item.variants.map((v) => ({
          '@type': 'Offer',
          name: v.name,
          price: v.price,
          priceCurrency: 'USD',
          ...(v.sku ? { sku: v.sku } : {}),
          availability: availability(item.inStock !== false && v.inStock !== false),
          itemCondition: 'https://schema.org/NewCondition',
          url,
        })),
      },
    };
  }

  return {
    ...base,
    offers: {
      '@type': 'Offer',
      price: item.price,
      priceCurrency: 'USD',
      availability: availability(isAvailable(item)),
      itemCondition: 'https://schema.org/NewCondition',
      url,
    },
  };
}

export function breadcrumbJsonLd(crumbs: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
}
