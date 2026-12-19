// PLACEHOLDER products for the homepage "Best sellers" grid.
// These will be replaced by real products from Sanity. Prices here are
// made up for the layout only.
import { photos } from './photos';

export const bestSellers = [
  {
    name: 'Grand Canyon National Park',
    href: '/shop',
    priceFrom: 65,
    image: photos.grandCanyon,
    hoverImage: photos.grandCanyonDetail,
    badge: 'Best seller',
  },
  {
    name: 'Colorado',
    href: '/shop',
    priceFrom: 85,
    image: photos.colorado,
    hoverImage: photos.coloradoDetail,
  },
  {
    name: 'Glacier National Park',
    href: '/shop',
    priceFrom: 55,
    image: photos.glacier,
    hoverImage: photos.glacierDetail,
  },
  {
    name: 'France',
    href: '/shop',
    priceFrom: 95,
    image: photos.france,
    hoverImage: photos.franceDetail,
  },
];
