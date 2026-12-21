// Turns a Field Notes post (text, photos, videos, product cards) into HTML.
import { escapeHTML, toHTML } from '@portabletext/to-html';
import type { PortableTextBlock } from '@portabletext/types';
import { formatPrice } from '../format';
import { videoEmbedUrl } from '../video';
import { hasPriceRange, lowestPrice } from './catalog';
import { hasImage, imageSrcSet, imageUrl, naturalAspect } from './image';
import type { Bundle, Post, PostImageBlock, Product } from './types';

type Item = Product | Bundle;

export function postBodyToHtml(body: Post['body'], itemsById: Map<string, Item>): string {
  if (!body?.length) return '';
  return toHTML(body as PortableTextBlock[], {
    components: {
      types: {
        postImage: ({ value }: { value: PostImageBlock }) => {
          if (!hasImage(value)) return '';
          const aspect = naturalAspect(value) ?? 1.5;
          const width = 1600;
          return `<figure class="post-figure${value.wide ? ' post-figure--wide' : ''}">
            <img src="${escapeHTML(imageUrl(value, 1200))}" srcset="${escapeHTML(imageSrcSet(value, [480, 800, 1200, 1600, 2000]))}"
              sizes="${value.wide ? '(min-width: 1024px) 960px, 100vw' : '(min-width: 768px) 680px, 100vw'}"
              alt="${escapeHTML(value.alt ?? '')}" width="${width}" height="${Math.round(width / aspect)}" loading="lazy" decoding="async" />
            ${value.caption ? `<figcaption>${escapeHTML(value.caption)}</figcaption>` : ''}
          </figure>`;
        },
        videoEmbed: ({ value }: { value: { url: string; caption?: string } }) => {
          const src = videoEmbedUrl(value.url);
          if (!src) return '';
          const title = value.caption || 'Video';
          return `<figure class="post-figure">
            <div class="post-video"><iframe src="${escapeHTML(src)}" title="${escapeHTML(title)}" loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
            ${value.caption ? `<figcaption>${escapeHTML(value.caption)}</figcaption>` : ''}
          </figure>`;
        },
        productCallout: ({ value }: { value: { productId?: string; note?: string } }) => {
          const item = value.productId ? itemsById.get(value.productId) : undefined;
          if (!item) return ''; // Product unpublished or deleted: quietly leave it out.
          const photo = item.photos?.find(hasImage);
          const price = item._type === 'bundle' ? item.price : lowestPrice(item);
          const from = item._type === 'product' && hasPriceRange(item) ? 'From ' : '';
          const href = `/products/${item.slug}`;
          return `<aside class="post-product" aria-label="Product: ${escapeHTML(item.name)}">
            <a href="${href}" class="post-product__image" tabindex="-1" aria-hidden="true">${
              photo
                ? `<img src="${escapeHTML(imageUrl(photo, 320, 4 / 5))}" srcset="${escapeHTML(imageSrcSet(photo, [160, 320, 480], 4 / 5))}" sizes="128px" alt="" width="160" height="200" loading="lazy" />`
                : ''
            }</a>
            <div class="post-product__text">
              ${value.note ? `<p class="post-product__note">${escapeHTML(value.note)}</p>` : ''}
              <p class="post-product__name"><a href="${href}">${escapeHTML(item.name)}</a></p>
              <p class="post-product__price">${from}${formatPrice(price)}</p>
              <a href="${href}" class="post-product__button">View map</a>
            </div>
          </aside>`;
        },
      },
      marks: {
        link: ({ children, value }) => {
          const href = typeof value?.href === 'string' ? value.href : '';
          const safe = /^(https?:|mailto:|\/)/i.test(href) ? href : '#';
          const external = /^https?:/i.test(safe) && !safe.includes('latitudemaps.com');
          return `<a href="${escapeHTML(safe)}"${external ? ' rel="noopener" target="_blank"' : ''}>${children}</a>`;
        },
      },
    },
    onMissingComponent: false,
  });
}

/** Rough reading time in minutes, from the post's text. */
export function readingMinutes(body: Post['body']): number {
  const words = (body ?? [])
    .flatMap((b) => ('children' in b && Array.isArray(b.children) ? b.children : []))
    .map((c) => (c as { text?: string }).text ?? '')
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** "behind-the-scenes" style address for a tag. */
export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
