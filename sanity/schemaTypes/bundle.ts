import { ComponentIcon } from '@sanity/icons/Component';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { photoMember, priceField, slugField, sortOrderField } from './fields';

export const bundle = defineType({
  name: 'bundle',
  title: 'Bundle',
  type: 'document',
  icon: ComponentIcon,
  fields: [
    defineField({
      name: 'name',
      title: 'Name (required)',
      description: 'E.g. "Smoky Mountains Trio".',
      type: 'string',
      validation: (rule) => rule.required().error('Give the bundle a name.'),
    }),
    slugField({
      description: 'The end of the bundle\'s web address: latitudemaps.com/products/<this>.',
    }),
    defineField({
      name: 'products',
      title: 'Products included (required)',
      description: 'Pick at least two products. Drag to reorder.',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'product' }], options: { disableNew: true } })],
      validation: (rule) =>
        rule.required().min(2).unique().error('Add at least two different products.'),
    }),
    priceField({
      name: 'price',
      title: 'Bundle price in USD (required)',
      description: 'What the whole bundle costs, e.g. 90.',
      required: true,
    }),
    defineField({
      name: 'inStock',
      title: 'In stock',
      description: 'Turn off to show "Sold out".',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'photos',
      title: 'Photos (at least one to publish)',
      description: 'Drag to reorder; the first photo is the main one. Click a photo to add its alt text.',
      type: 'array',
      of: [photoMember],
      options: { layout: 'grid' },
      validation: (rule) => rule.min(1).error('Add at least one photo before publishing.'),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      description: 'What\'s in the bundle and why it makes a good gift.',
      type: 'blockContent',
    }),
    sortOrderField(),
  ],
  orderings: [
    { title: 'Sort order', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] },
    { title: 'Name', name: 'name', by: [{ field: 'name', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'name', price: 'price', count: 'products.length', media: 'photos.0' },
    prepare: ({ title, price, media }) => ({
      title,
      subtitle: typeof price === 'number' ? `Bundle · $${price}` : 'Bundle',
      media,
    }),
  },
});
