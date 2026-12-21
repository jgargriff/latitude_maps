import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { singlePhotoField, slugField } from './fields';

// A Field Notes blog post.
export const post = defineType({
  name: 'post',
  title: 'Field Note',
  type: 'document',
  icon: DocumentTextIcon,
  groups: [
    { name: 'content', title: 'Post', default: true },
    { name: 'details', title: 'Tags & products' },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Title (required)',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.required().error('Give the post a title.'),
    }),
    slugField({
      source: 'title',
      group: 'content',
      description: 'The end of the post\'s web address: latitudemaps.com/field-notes/<this>.',
    }),
    defineField({
      name: 'publishedAt',
      title: 'Date (required)',
      description: 'Shown on the post. Newest posts are listed first.',
      type: 'datetime',
      group: 'content',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    {
      ...singlePhotoField({
        name: 'coverImage',
        title: 'Cover photo (required)',
        description: 'Shown at the top of the post, in the list of posts, and when the post is shared.',
        group: 'content',
      }),
      validation: (rule) => rule.required().error('Add a cover photo before publishing.'),
    },
    defineField({
      name: 'excerpt',
      title: 'Short summary (required)',
      description:
        'One or two sentences shown in the list of posts, in search results and in the RSS feed. Aim for under 200 characters.',
      type: 'text',
      rows: 3,
      group: 'content',
      validation: (rule) => [
        rule.required().error('Add a short summary.'),
        rule.max(200).warning('Try to keep this under 200 characters.'),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Post',
      description:
        'Write the post here. Use the + button (or "Insert") to add a photo, a YouTube/Vimeo video, or a product card.',
      type: 'postBody',
      group: 'content',
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      description: 'A few words to group posts, e.g. "Behind the scenes", "Trips", "How it\'s made". Press Enter after each.',
      type: 'array',
      group: 'details',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
    }),
    defineField({
      name: 'relatedProducts',
      title: 'Related products',
      description: 'Shown as "Shop the story" at the end of the post. Pick up to 4.',
      type: 'array',
      group: 'details',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'product' }, { type: 'bundle' }],
          options: { disableNew: true },
        }),
      ],
      validation: (rule) => rule.max(4).unique(),
    }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', date: 'publishedAt', media: 'coverImage' },
    prepare: ({ title, date, media }) => ({
      title,
      subtitle: date ? new Date(date).toLocaleDateString('en-US', { dateStyle: 'medium' }) : 'No date',
      media,
    }),
  },
});
