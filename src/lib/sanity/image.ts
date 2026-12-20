// Builds image addresses on Sanity's image service, which resizes, crops and
// converts photos to modern formats (WebP/AVIF) on the fly. That way the
// big original photos you upload are never sent to visitors as-is.
import { createImageUrlBuilder } from '@sanity/image-url';
import { dataset, projectId } from '../../../sanity/env';
import type { SanityPhoto } from './types';

const builder = createImageUrlBuilder({ projectId, dataset });

export function hasImage(photo?: SanityPhoto | null): photo is SanityPhoto {
  return Boolean(photo?.asset?._ref || photo?.asset?._id);
}

/**
 * One image address. Give an aspect ratio (width / height) to crop to that
 * shape, respecting the focus point set in the Studio.
 */
export function imageUrl(photo: SanityPhoto, width: number, aspect?: number): string {
  let img = builder.image(photo).width(width).auto('format').quality(80);
  if (aspect) img = img.height(Math.round(width / aspect)).fit('crop');
  else img = img.fit('max');
  return img.url();
}

/** A set of sizes for the browser to pick from (srcset). */
export function imageSrcSet(photo: SanityPhoto, widths: number[], aspect?: number): string {
  return widths.map((w) => `${imageUrl(photo, w, aspect)} ${w}w`).join(', ');
}

/** The photo's own shape (width / height), if Sanity told us. */
export function naturalAspect(photo: SanityPhoto): number | undefined {
  const fromMeta = photo.asset?.metadata?.dimensions?.aspectRatio;
  if (fromMeta) return fromMeta;
  // Asset ids look like image-<hash>-1086x994-png
  const match = (photo.asset?._ref ?? photo.asset?._id ?? '').match(/-(\d+)x(\d+)-/);
  return match ? Number(match[1]) / Number(match[2]) : undefined;
}

/** A 1200×630 picture for link previews (Facebook, iMessage, Slack...). */
export function socialImageUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(1200).height(630).fit('crop').auto('format').quality(80).url();
}
