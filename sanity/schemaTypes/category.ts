import { TagIcon } from '@sanity/icons/Tag';
import { defineField, defineType } from 'sanity';
import { singlePhotoField, slugField, sortOrderField } from './fields';

export const category = defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({
      name: 'name',
      title: 'Name (required)',
      description: 'Shown on the site, e.g. "National Parks".',
      type: 'string',
      validation: (rule) => rule.required().error('Give the category a name.'),
    }),
    slugField({
      description: 'Used in the web address, e.g. "national-parks" → latitudemaps.com/shop/national-parks.',
    }),
    defineField({
      name: 'description',
      title: 'Short description',
      description: 'One or two sentences shown at the top of the category page.',
      type: 'text',
      rows: 3,
    }),
    singlePhotoField({
      name: 'heroImage',
      title: 'Photo',
      description: 'Used for the round category tile on the homepage and at the top of the category page.',
    }),
    defineField({
      name: 'comingSoon',
      title: 'Coming soon',
      description: 'Turn on to show the category with a "Coming soon" label instead of a link.',
      type: 'boolean',
      initialValue: false,
    }),
    sortOrderField(),
  ],
  orderings: [
    { title: 'Sort order', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] },
    { title: 'Name', name: 'name', by: [{ field: 'name', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'name', media: 'heroImage', comingSoon: 'comingSoon' },
    prepare: ({ title, media, comingSoon }) => ({
      title,
      subtitle: comingSoon ? 'Coming soon' : undefined,
      media,
    }),
  },
});
