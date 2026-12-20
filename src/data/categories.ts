// Backup photos for the round category tiles on the homepage.
// A category's own photo in Sanity is always used first; these only fill in
// until you add one. `focus` moves the photo inside the circle ("left% top%").
import type { ImageMetadata } from 'astro';
import { photos } from './photos';

export const categoryFallbackPhotos: Record<string, { image: ImageMetadata; alt: string; focus: string }> = {
  'us-states': { image: photos.colorado.src, alt: photos.colorado.alt, focus: '55% 50%' },
  countries: { image: photos.france.src, alt: photos.france.alt, focus: '55% 55%' },
  'national-parks': { image: photos.grandCanyon.src, alt: photos.grandCanyon.alt, focus: '58% 50%' },
  'peaks-trails': { image: photos.glacier.src, alt: photos.glacier.alt, focus: '50% 45%' },
};
