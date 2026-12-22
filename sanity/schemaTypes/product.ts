import { PackageIcon } from '@sanity/icons/Package';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { photoMember, priceField, slugField, sortOrderField } from './fields';

const usd = (n?: number) => (typeof n === 'number' ? `$${n % 1 === 0 ? n : n.toFixed(2)}` : 'no price');

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  icon: PackageIcon,
  groups: [
    { name: 'basics', title: 'Basics', default: true },
    { name: 'photos', title: 'Photos & text' },
    { name: 'details', title: 'Details' },
    { name: 'variants', title: 'Sizes & options' },
    { name: 'display', title: 'Display' },
  ],
  fields: [
    // ── Basics ───────────────────────────────────────────────
    defineField({
      name: 'name',
      title: 'Name (required)',
      description: 'The product name customers see, e.g. "Colorado" or "Glacier National Park".',
      type: 'string',
      group: 'basics',
      validation: (rule) => rule.required().error('Give the product a name.'),
    }),
    slugField({
      group: 'basics',
      description:
        'The end of the product\'s web address: latitudemaps.com/products/<this>. If the product was on Shopify, keep the old one so existing links keep working.',
    }),
    defineField({
      name: 'category',
      title: 'Category (required)',
      description: 'Which part of the shop this belongs in.',
      type: 'reference',
      to: [{ type: 'category' }],
      group: 'basics',
      options: { disableNew: true },
      validation: (rule) => rule.required().error('Pick a category.'),
    }),
    priceField({
      name: 'price',
      title: 'Price in USD (required)',
      description:
        'The price in US dollars, e.g. 80. If you add sizes or options below, use the lowest option price here.',
      required: true,
      group: 'basics',
    }),
    defineField({
      name: 'compareAtPrice',
      title: 'Compare-at price in USD',
      description: 'Optional. The original price, shown crossed out to show a sale. Leave empty if not on sale.',
      type: 'number',
      group: 'basics',
      validation: (rule) =>
        rule.min(0).precision(2).custom((value, context) => {
          const price = (context.document as { price?: number } | undefined)?.price;
          if (typeof value === 'number' && typeof price === 'number' && value <= price) {
            return 'The compare-at price should be higher than the price, or left empty.';
          }
          return true;
        }),
    }),
    defineField({
      name: 'wholesalePrice',
      title: 'Wholesale price in USD',
      description:
        'Optional. What shops pay, shown only on the password-protected wholesale line sheet. Leave empty to use the wholesale discount from Site settings (e.g. 50% off the price).',
      type: 'number',
      group: 'basics',
      validation: (rule) =>
        rule.min(0).precision(2).custom((value, context) => {
          const price = (context.document as { price?: number } | undefined)?.price;
          if (typeof value === 'number' && typeof price === 'number' && value >= price) {
            return 'The wholesale price should be lower than the price.';
          }
          return true;
        }),
    }),
    defineField({
      name: 'inStock',
      title: 'In stock',
      description: 'Turn off to show "Sold out" and stop people buying it.',
      type: 'boolean',
      group: 'basics',
      initialValue: true,
      validation: (rule) => rule.required(),
    }),

    // ── Photos & text ────────────────────────────────────────
    defineField({
      name: 'photos',
      title: 'Photos (at least one to publish)',
      description:
        'Drag to reorder. The first photo is the main one in the shop; the second shows when someone hovers over it. Click a photo to add its alt text.',
      type: 'array',
      group: 'photos',
      of: [photoMember],
      options: { layout: 'grid' },
      validation: (rule) => rule.min(1).error('Add at least one photo before publishing.'),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short description',
      description: 'One or two sentences shown near the price. Aim for under 200 characters.',
      type: 'text',
      rows: 3,
      group: 'photos',
      validation: (rule) => rule.max(200).warning('Try to keep this under 200 characters.'),
    }),
    defineField({
      name: 'description',
      title: 'Long description',
      description: 'The full product story, shown further down the product page. You can use bold, lists and links.',
      type: 'blockContent',
      group: 'photos',
    }),

    // ── Details ──────────────────────────────────────────────
    defineField({
      name: 'dimensions',
      title: 'Size / dimensions',
      description: 'E.g. "12 × 9 × 1 in". If sizes vary by option, put each size in the option name instead.',
      type: 'string',
      group: 'details',
    }),
    defineField({
      name: 'sku',
      title: 'SKU',
      description:
        'Optional stock code, shown on the wholesale line sheet, e.g. "LM-CO-12". If the product has sizes or options, give each option its own SKU instead.',
      type: 'string',
      group: 'details',
    }),
    defineField({
      name: 'materials',
      title: 'Materials',
      description: 'E.g. "PLA plastic, printed in layers; walnut stand".',
      type: 'string',
      group: 'details',
    }),

    // ── Sizes & options ──────────────────────────────────────
    defineField({
      name: 'variants',
      title: 'Sizes & options',
      description:
        'Optional. Add these only if the product comes in more than one size or style, each with its own price. Leave empty for a single version.',
      type: 'array',
      group: 'variants',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'variant',
          title: 'Option',
          fields: [
            defineField({
              name: 'name',
              title: 'Option name (required)',
              description: 'What the customer picks, e.g. "Large (18 in)" or "With stand".',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            priceField({
              name: 'price',
              title: 'Price in USD (required)',
              description: 'The price for this option.',
              required: true,
            }),
            defineField({
              name: 'compareAtPrice',
              title: 'Compare-at price in USD',
              description: 'Optional original price for a sale.',
              type: 'number',
              validation: (rule) => rule.min(0).precision(2),
            }),
            defineField({
              name: 'wholesalePrice',
              title: 'Wholesale price in USD',
              description: 'Optional. Leave empty to use the wholesale discount from Site settings.',
              type: 'number',
              validation: (rule) =>
                rule.min(0).precision(2).custom((value, context) => {
                  const price = (context.parent as { price?: number } | undefined)?.price;
                  if (typeof value === 'number' && typeof price === 'number' && value >= price) {
                    return 'The wholesale price should be lower than the price.';
                  }
                  return true;
                }),
            }),
            defineField({
              name: 'inStock',
              title: 'In stock',
              type: 'boolean',
              initialValue: true,
            }),
            defineField({
              name: 'sku',
              title: 'SKU',
              description: 'Optional stock code, shown on the wholesale line sheet.',
              type: 'string',
            }),
          ],
          preview: {
            select: { title: 'name', price: 'price', inStock: 'inStock' },
            prepare: ({ title, price, inStock }) => ({
              title,
              subtitle: `${usd(price)}${inStock === false ? ' · sold out' : ''}`,
            }),
          },
        }),
      ],
    }),

    // ── Display ──────────────────────────────────────────────
    defineField({
      name: 'featured',
      title: 'Featured',
      description: 'Turn on to show this in "Best sellers" on the homepage.',
      type: 'boolean',
      group: 'display',
      initialValue: false,
    }),
    sortOrderField('display'),
  ],
  orderings: [
    { title: 'Sort order', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] },
    { title: 'Name', name: 'name', by: [{ field: 'name', direction: 'asc' }] },
    { title: 'Price, low to high', name: 'priceAsc', by: [{ field: 'price', direction: 'asc' }] },
  ],
  preview: {
    select: {
      title: 'name',
      category: 'category.name',
      price: 'price',
      inStock: 'inStock',
      featured: 'featured',
      media: 'photos.0',
    },
    prepare: ({ title, category, price, inStock, featured, media }) => ({
      title,
      subtitle: [category, usd(price), inStock === false ? 'sold out' : null, featured ? '★ featured' : null]
        .filter(Boolean)
        .join(' · '),
      media,
    }),
  },
});
