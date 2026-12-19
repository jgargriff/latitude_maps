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

// TODO: replace with the real Latitude Maps profile addresses.
export const socialLinks = [
  { label: 'Instagram', href: 'https://www.instagram.com/', icon: 'instagram' },
  { label: 'TikTok', href: 'https://www.tiktok.com/', icon: 'tiktok' },
  { label: 'YouTube', href: 'https://www.youtube.com/', icon: 'youtube' },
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
