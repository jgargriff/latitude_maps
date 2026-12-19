// Shop categories shown as round tiles on the homepage.
// Categories without a photo show a soft contour-line pattern until one is added.
// `focus` moves the photo inside the circle ("left% top%").
import { photos } from './photos';

export const categories = [
  { name: 'US States', href: '/shop', image: photos.colorado.src, alt: photos.colorado.alt, focus: '55% 50%' },
  { name: 'Countries', href: '/shop', image: photos.france.src, alt: photos.france.alt, focus: '55% 55%' },
  { name: 'National Parks', href: '/shop', image: photos.grandCanyon.src, alt: photos.grandCanyon.alt, focus: '58% 50%' },
  { name: 'Peaks & Trails', href: '/shop', image: photos.glacier.src, alt: photos.glacier.alt, focus: '50% 45%' },
  { name: 'Cities', href: '/shop', comingSoon: true },
  { name: 'Gifts', href: '/shop' },
];
