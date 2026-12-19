// Product photos and their alt text, in one place so they're easy to reuse.
// Alt text describes what's in the photo for people using screen readers
// (and helps Google understand the image).
import grandCanyon from '../assets/products/grand-canyon-relief-map.jpg';
import grandCanyonDetail from '../assets/products/grand-canyon-relief-map-detail.jpg';
import colorado from '../assets/products/colorado-relief-map.jpg';
import coloradoDetail from '../assets/products/colorado-relief-map-detail.jpg';
import france from '../assets/products/france-relief-map.jpg';
import franceDetail from '../assets/products/france-relief-map-detail.jpg';
import glacier from '../assets/products/glacier-national-park-relief-map.jpg';
import glacierDetail from '../assets/products/glacier-national-park-relief-map-detail.jpg';

export const photos = {
  grandCanyon: {
    src: grandCanyon,
    alt: 'Sand-colored 3D printed relief map of the Grand Canyon on a black display stand, the canyon and its side canyons carved deep into the surface',
  },
  grandCanyonDetail: {
    src: grandCanyonDetail,
    alt: 'Close-up of the Grand Canyon relief map showing the winding canyon walls in raised, shadowed detail',
  },
  colorado: {
    src: colorado,
    alt: 'Gray 3D printed topographic map of Colorado on a small stand, the Rocky Mountains rising sharply from the flat eastern plains',
  },
  coloradoDetail: {
    src: coloradoDetail,
    alt: 'Close-up of the Colorado relief map showing rugged mountain ranges and river valleys',
  },
  france: {
    src: france,
    alt: 'Blue 3D printed relief map of France, cut to the shape of the country, with the Alps and Pyrenees raised along its borders',
  },
  franceDetail: {
    src: franceDetail,
    alt: 'Close-up of the blue France relief map showing the raised Alps along the eastern border',
  },
  glacier: {
    src: glacier,
    alt: 'Hand holding a gray 3D printed relief map of Glacier National Park against a white wall, its jagged peaks and valleys casting shadows',
  },
  glacierDetail: {
    src: glacierDetail,
    alt: 'Close-up of the Glacier National Park relief map showing dense, sharp mountain ridges',
  },
} as const;
