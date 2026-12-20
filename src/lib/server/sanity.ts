// Reading live data from Sanity on the server (at checkout time, not build time),
// and writing orders.
import { createClient, type SanityClient } from '@sanity/client';
import { apiVersion, dataset, projectId } from '../../../sanity/env';
import type { SanityPhoto } from '../sanity/types';
import type { ShippingSettings } from '../shipping';
import { requireEnv } from './env';

/** Public, read-only, always fresh (no cache), published content only. */
export const liveClient = createClient({ projectId, dataset, apiVersion, useCdn: false, perspective: 'published' });

let writeClient: SanityClient | undefined;
/** Can write (orders). Needs SANITY_API_WRITE_TOKEN. */
export function getWriteClient(): SanityClient {
  writeClient ??= createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token: requireEnv('SANITY_API_WRITE_TOKEN'),
  });
  return writeClient;
}

export interface LiveItem {
  _id: string;
  _type: 'product' | 'bundle';
  name: string;
  slug: string;
  price: number;
  inStock?: boolean | null;
  photo?: SanityPhoto | null;
  variants?: { _key: string; name: string; price: number; inStock?: boolean | null }[] | null;
}

/** Current price, stock and options for the given products/bundles. */
export async function fetchLiveItems(ids: string[]): Promise<LiveItem[]> {
  return liveClient.fetch(
    `*[_id in $ids && _type in ["product", "bundle"] && defined(price)]{
      _id, _type, name, "slug": slug.current, price, inStock,
      "photo": photos[0]{ asset, crop, hotspot },
      variants[]{ _key, name, price, inStock }
    }`,
    { ids },
  );
}

export async function fetchLiveSettings(): Promise<ShippingSettings | null> {
  return liveClient.fetch(
    `*[_id == "siteSettings"][0]{ shippingName, shippingRate, freeShippingOver, deliveryMinDays, deliveryMaxDays }`,
  );
}
