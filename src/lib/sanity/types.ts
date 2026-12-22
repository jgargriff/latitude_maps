// The shapes of the data the site reads from Sanity.
// Matches the schemas in sanity/schemaTypes/.
import type { PortableTextBlock } from '@portabletext/types';
import type { ShippingSettings } from '../shipping';
import type { Platform } from '../social';
import type { WholesaleSettings } from '../wholesale';

export interface SanityPhoto {
  _key?: string;
  alt?: string;
  asset?: {
    _ref?: string;
    _id?: string;
    metadata?: { lqip?: string; dimensions?: { width: number; height: number; aspectRatio: number } };
  };
  crop?: { top: number; bottom: number; left: number; right: number };
  hotspot?: { x: number; y: number; height: number; width: number };
}

export interface CategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface Category extends CategoryRef {
  description?: string;
  heroImage?: SanityPhoto;
  comingSoon?: boolean;
  sortOrder?: number;
  _updatedAt?: string;
}

export interface Variant {
  _key: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  inStock?: boolean;
  sku?: string;
}

export interface Product {
  _id: string;
  _type: 'product';
  _createdAt: string;
  _updatedAt?: string;
  name: string;
  slug: string;
  category?: CategoryRef | null;
  price: number;
  compareAtPrice?: number | null;
  inStock?: boolean;
  featured?: boolean;
  sortOrder?: number;
  photos?: SanityPhoto[] | null;
  shortDescription?: string | null;
  description?: PortableTextBlock[] | null;
  dimensions?: string | null;
  materials?: string | null;
  variants?: Variant[] | null;
}

export interface BundleItem {
  _id: string;
  name: string;
  slug: string;
  price: number;
  inStock?: boolean;
  photos?: SanityPhoto[] | null;
  variants?: Pick<Variant, 'price'>[] | null;
}

export interface Bundle {
  _id: string;
  _type: 'bundle';
  _createdAt: string;
  _updatedAt?: string;
  name: string;
  slug: string;
  price: number;
  inStock?: boolean;
  photos?: SanityPhoto[] | null;
  description?: PortableTextBlock[] | null;
  products?: (BundleItem | null)[] | null;
  sortOrder?: number;
}

export interface PostImageBlock extends SanityPhoto {
  _type: 'postImage';
  _key: string;
  caption?: string;
  wide?: boolean;
}

export interface Post {
  _id: string;
  _updatedAt?: string;
  title: string;
  slug: string;
  publishedAt: string;
  excerpt?: string | null;
  tags?: string[] | null;
  coverImage?: SanityPhoto | null;
  /** IDs of related products/bundles; look them up in the catalog. */
  relatedProductIds?: string[] | null;
  /** Rich text plus photos, videos and product cards. */
  body?: (PortableTextBlock | PostImageBlock | { _type: 'videoEmbed'; _key: string; url: string; caption?: string } | {
    _type: 'productCallout';
    _key: string;
    productId?: string;
    note?: string;
  })[] | null;
}

export interface SocialPost {
  _id: string;
  platform: Platform;
  url: string;
  title: string;
  caption?: string | null;
  /** YYYY-MM-DD */
  publishedAt?: string | null;
  featured?: boolean | null;
  coverImage?: SanityPhoto | null;
  relatedProductIds?: string[] | null;
}

export interface SiteSettings extends ShippingSettings, WholesaleSettings {
  /** ID of the product suggested inside the cart. */
  cartSuggestion?: string | null;
}

export interface Catalog {
  categories: Category[];
  products: Product[];
  bundles: Bundle[];
  /** null until Site settings is published in the Studio. */
  settings: SiteSettings | null;
  /** Published Field Notes, newest first. */
  posts: Post[];
  /** Published videos (YouTube/TikTok/Instagram), newest first. */
  socialPosts: SocialPost[];
}
