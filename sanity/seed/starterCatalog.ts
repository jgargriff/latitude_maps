// The starting catalog: 6 categories and 16 products.
// Categories are created published; products are created as DRAFTS
// (no photos or descriptions yet) so nothing appears on the site until you
// add photos and press Publish.
//
// Slugs match the old Shopify web addresses (latitudemaps.com/products/<slug>)
// so existing links and Google results keep working.

export const starterCategories = [
  { id: 'category-us-states', name: 'US States', slug: 'us-states', sortOrder: 10 },
  { id: 'category-countries', name: 'Countries', slug: 'countries', sortOrder: 20 },
  { id: 'category-national-parks', name: 'National Parks', slug: 'national-parks', sortOrder: 30 },
  { id: 'category-peaks-trails', name: 'Peaks & Trails', slug: 'peaks-trails', sortOrder: 40 },
  { id: 'category-cities', name: 'Cities', slug: 'cities', sortOrder: 50, comingSoon: true },
  { id: 'category-gifts', name: 'Gifts', slug: 'gifts', sortOrder: 60 },
] as const;

type CategoryId = (typeof starterCategories)[number]['id'];

export const starterProducts: { id: string; name: string; slug: string; price: number; category: CategoryId }[] = [
  // US States
  { id: 'product-california', name: 'California', slug: 'california-3d-printed-topographic-map', price: 150, category: 'category-us-states' },
  { id: 'product-colorado', name: 'Colorado', slug: 'colorado-3d-printed-topographic-map', price: 80, category: 'category-us-states' },
  { id: 'product-oregon', name: 'Oregon', slug: 'oregon-3d-printed-topographic-map', price: 80, category: 'category-us-states' },
  { id: 'product-tennessee', name: 'Tennessee', slug: 'tennessee-3d-printed-topographic-map', price: 80, category: 'category-us-states' },
  // Countries
  { id: 'product-france', name: 'France', slug: 'france-3d-printed-topographic-map', price: 95, category: 'category-countries' },
  { id: 'product-italy', name: 'Italy', slug: 'italy-3d-printed-topographic-map', price: 95, category: 'category-countries' },
  { id: 'product-mexico', name: 'Mexico', slug: 'mexico-3d-printed-topographic-map', price: 150, category: 'category-countries' },
  { id: 'product-spain-portugal', name: 'Spain & Portugal', slug: 'spain-portugal-3d-printed-topographic-map', price: 95, category: 'category-countries' },
  // National Parks
  { id: 'product-glacier-national-park', name: 'Glacier National Park', slug: 'glacier-national-park-3d-printed-topographic-map', price: 95, category: 'category-national-parks' },
  { id: 'product-grand-canyon', name: 'Grand Canyon', slug: 'grand-canyon-3d-printed-topographic-map', price: 80, category: 'category-national-parks' },
  { id: 'product-great-smoky-mountains', name: 'Great Smoky Mountains', slug: 'great-smoky-mountains-3d-printed-topographic-map', price: 80, category: 'category-national-parks' },
  // Peaks & Trails
  { id: 'product-cades-cove', name: 'Cades Cove', slug: 'cades-cove-3d-printed-topographic-map', price: 35, category: 'category-peaks-trails' },
  { id: 'product-kuwohi', name: 'Kuwohi', slug: 'kuwohi-3d-printed-topographic-map', price: 35, category: 'category-peaks-trails' },
  { id: 'product-mt-leconte', name: 'Mt. LeConte', slug: 'mt-leconte-3d-printed-topographic-map', price: 35, category: 'category-peaks-trails' },
  { id: 'product-owens-valley', name: 'Owens Valley (Eastern Sierra)', slug: 'owens-valley-eastern-sierra', price: 80, category: 'category-peaks-trails' },
  // Gifts
  { id: 'product-tennessee-magnet', name: 'Tennessee Magnet', slug: 'tennessee-magnet-3d-printed-topographic-map', price: 10, category: 'category-gifts' },
];
