// Rich text for Field Notes posts: everything in normal rich text, plus
// photos, embedded videos (YouTube/Vimeo) and product callouts.
// Keep the text styles in step with blockContent.ts.
import { ImageIcon } from '@sanity/icons/Image';
import { PackageIcon } from '@sanity/icons/Package';
import { PlayIcon } from '@sanity/icons/Play';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { videoEmbedUrl } from '../../src/lib/video';

export const postBody = defineType({
  name: 'postBody',
  title: 'Post text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'Heading', value: 'h2' },
        { title: 'Small heading', value: 'h3' },
        { title: 'Quote', value: 'blockquote' },
      ],
      lists: [
        { title: 'Bullets', value: 'bullet' },
        { title: 'Numbers', value: 'number' },
      ],
      marks: {
        decorators: [
          { title: 'Bold', value: 'strong' },
          { title: 'Italic', value: 'em' },
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Link',
            fields: [
              {
                name: 'href',
                type: 'url',
                title: 'Web address',
                validation: (rule) => rule.uri({ scheme: ['http', 'https', 'mailto'], allowRelative: true }),
              },
            ],
          },
        ],
      },
    }),

    // Photo inside the post
    defineArrayMember({
      type: 'image',
      name: 'postImage',
      title: 'Photo',
      icon: ImageIcon,
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text (required)',
          type: 'string',
          description: 'Describe the photo in one sentence for people using screen readers.',
          validation: (rule) => rule.required().error('Every photo needs alt text.'),
        }),
        defineField({
          name: 'caption',
          title: 'Caption',
          type: 'string',
          description: 'Optional. Shown under the photo.',
        }),
        defineField({
          name: 'wide',
          title: 'Extra wide',
          type: 'boolean',
          description: 'Turn on to let the photo spill wider than the text on big screens.',
          initialValue: false,
        }),
      ],
    }),

    // YouTube / Vimeo video
    defineArrayMember({
      type: 'object',
      name: 'videoEmbed',
      title: 'Video',
      icon: PlayIcon,
      fields: [
        defineField({
          name: 'url',
          title: 'Video link (required)',
          type: 'url',
          description: 'Paste a YouTube or Vimeo link, e.g. https://www.youtube.com/watch?v=…',
          validation: (rule) =>
            rule.required().custom((url) =>
              !url || videoEmbedUrl(url) ? true : 'Use a YouTube or Vimeo link.',
            ),
        }),
        defineField({ name: 'caption', title: 'Caption', type: 'string' }),
      ],
      preview: {
        select: { url: 'url', caption: 'caption' },
        prepare: ({ url, caption }) => ({ title: caption || 'Video', subtitle: url }),
      },
    }),

    // A product card inside the post
    defineArrayMember({
      type: 'object',
      name: 'productCallout',
      title: 'Product',
      icon: PackageIcon,
      fields: [
        defineField({
          name: 'product',
          title: 'Product (required)',
          type: 'reference',
          to: [{ type: 'product' }, { type: 'bundle' }],
          options: { disableNew: true },
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: 'note',
          title: 'Short note',
          type: 'string',
          description: 'Optional line shown on the card, e.g. "The map from this trip".',
        }),
      ],
      preview: {
        select: { title: 'product.name', note: 'note', media: 'product.photos.0' },
        prepare: ({ title, note, media }) => ({ title: title ?? 'Product', subtitle: note ?? 'Product card', media }),
      },
    }),
  ],
});
