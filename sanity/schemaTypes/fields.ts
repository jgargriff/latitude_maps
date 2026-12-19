// Small building blocks shared by several document types.
import { defineArrayMember, defineField } from 'sanity';

/** A price in US dollars, as a plain number like 80 or 79.99. */
export function priceField(options: {
  name: string;
  title: string;
  description: string;
  required?: boolean;
  group?: string;
}) {
  return defineField({
    name: options.name,
    title: options.title,
    description: options.description,
    type: 'number',
    group: options.group,
    validation: (rule) => {
      let r = rule.min(0).precision(2).error('Use a dollar amount like 80 or 79.99.');
      if (options.required) r = r.required().error('Add a price before publishing.');
      return r;
    },
  });
}

/** A photo with a required alt text box underneath. */
export const photoMember = defineArrayMember({
  type: 'image',
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alt text (required)',
      type: 'string',
      description:
        'Describe the photo in one sentence for people using screen readers, e.g. "Gray 3D printed relief map of Colorado on a small stand". Don\'t start with "Photo of".',
      validation: (rule) => rule.required().error('Every photo needs alt text.'),
    }),
  ],
});

/** One photo with alt text (used for single images like category heroes). */
export function singlePhotoField(options: { name: string; title: string; description: string; group?: string }) {
  return defineField({
    name: options.name,
    title: options.title,
    description: options.description,
    type: 'image',
    group: options.group,
    options: { hotspot: true },
    fields: [
      defineField({
        name: 'alt',
        title: 'Alt text (required)',
        type: 'string',
        description: 'Describe the photo in one sentence for people using screen readers.',
        validation: (rule) =>
          rule.custom((alt, context) => {
            const parent = context.parent as { asset?: unknown } | undefined;
            if (parent?.asset && !alt) return 'Add alt text for this photo.';
            return true;
          }),
      }),
    ],
  });
}

/** Web address field that fills itself from the name. */
export function slugField(options: { description: string; group?: string; source?: string }) {
  return defineField({
    name: 'slug',
    title: 'Web address (required)',
    description: options.description,
    type: 'slug',
    group: options.group,
    options: { source: options.source ?? 'name', maxLength: 96 },
    validation: (rule) => rule.required().error('Click "Generate" to create the web address.'),
  });
}

/** Number used to put items in order: lower numbers come first. */
export function sortOrderField(group?: string) {
  return defineField({
    name: 'sortOrder',
    title: 'Sort order',
    description: 'Lower numbers show first (for example 10, 20, 30). Leave gaps so you can slot new items in between.',
    type: 'number',
    group,
    initialValue: 100,
  });
}
