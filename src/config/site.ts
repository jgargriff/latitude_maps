// Site-wide settings: navigation, social links and footer links.
// Edit this file to change what appears in the header and footer.

export const siteName = 'Latitude Maps';
export const siteDescription =
  '3D printed topographic relief maps of US states, countries, national parks and peaks.';

export const mainNav = [
  { label: 'Shop', href: '/shop' },
  { label: 'Field Notes', href: '/field-notes' },
  { label: 'Videos', href: '/videos' },
  { label: 'Wholesale', href: '/wholesale' },
  { label: 'About', href: '/about' },
] as const;

// Quick-search buttons under the search box on the Shop page.
// Each one fills the search box with that word. Change freely.
export const popularSearches = ['Tennessee', 'Smoky Mountains', 'Colorado', 'National Parks', 'Magnets'];

// Shown on every product page under the Add to cart button.
// TODO: add your real handling time once you've decided it, e.g. "Ships in 3–5 business days".
export const shippingNote = {
  title: 'Made to order',
  text: 'Each map is printed and finished by hand in the USA.',
  link: { label: 'Shipping & returns', href: '/shipping-returns' },
};

// Latitude Maps social profiles (footer and Videos page).
export const socialLinks = [
  { label: 'Instagram', href: 'https://www.instagram.com/latitudemaps/', icon: 'instagram' },
  { label: 'TikTok', href: 'https://www.tiktok.com/@latitudemaps', icon: 'tiktok' },
  { label: 'YouTube', href: 'https://www.youtube.com/@LatitudeMaps', icon: 'youtube' },
] as const;

export const footerLinks = {
  shop: [
    { label: 'Shop all', href: '/shop' },
    { label: 'Wholesale', href: '/wholesale' },
    { label: 'Field Notes', href: '/field-notes' },
    { label: 'Videos', href: '/videos' },
  ],
  help: [
    { label: 'FAQ', href: '/faq' },
    { label: 'Shipping & Returns', href: '/shipping-returns' },
    { label: 'Contact', href: '/contact' },
    { label: 'About', href: '/about' },
  ],
  policies: [
    { label: 'Shipping & Returns', href: '/shipping-returns' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
} as const;
