import { PlayIcon } from '@sanity/icons/Play';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { PLATFORMS, platformName, socialUrlProblem, type Platform } from '../../src/lib/social';
import { singlePhotoField } from './fields';

// A video or post from YouTube, TikTok or Instagram, shown on /videos and in
// the homepage "Follow along" strip.
export const socialPost = defineType({
  name: 'socialPost',
  title: 'Video',
  type: 'document',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'platform',
      title: 'Platform (required)',
      type: 'string',
      options: { list: PLATFORMS, layout: 'radio', direction: 'horizontal' },
      validation: (rule) => rule.required().error('Pick where the video is posted.'),
    }),
    defineField({
      name: 'url',
      title: 'Link (required)',
      description:
        'Paste the link to the single video or post. TikTok: use the full link with /video/ in it. Instagram: a /p/ or /reel/ link.',
      type: 'url',
      validation: (rule) =>
        rule
          .required()
          .error('Paste the video link.')
          .custom((url, context) =>
            socialUrlProblem((context.document as { platform?: Platform } | undefined)?.platform, url),
          ),
    }),
    defineField({
      name: 'title',
      title: 'Title (required)',
      description: 'Short and clear, e.g. "Printing the Grand Canyon in 60 seconds".',
      type: 'string',
      validation: (rule) => rule.required().error('Give the video a title.'),
    }),
    defineField({
      name: 'caption',
      title: 'Short caption',
      description: 'One or two sentences shown under the video. Aim for under 160 characters.',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(160).warning('Try to keep this under 160 characters.'),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Date (required)',
      description: 'When it was posted. Newest videos show first.',
      type: 'date',
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'featured',
      title: 'Featured',
      description: 'Turn on to show this one large at the top of the Videos page. If several are featured, the newest wins.',
      type: 'boolean',
      initialValue: false,
    }),
    {
      ...singlePhotoField({
        name: 'coverImage',
        title: 'Cover photo',
        description:
          'Shown until someone taps play. YouTube videos get one automatically, so this is optional for them. For TikTok and Instagram, add a screenshot or photo so the card doesn’t look blank.',
      }),
      validation: (rule) =>
        rule.custom((value, context) => {
          const platform = (context.document as { platform?: Platform } | undefined)?.platform;
          const hasImage = Boolean((value as { asset?: unknown } | undefined)?.asset);
          if (platform && platform !== 'youtube' && !hasImage) {
            return `${platformName(platform)} doesn’t share thumbnails, so add a cover photo or the card will show a plain placeholder.`;
          }
          return true;
        }).warning(),
    },
    defineField({
      name: 'relatedProducts',
      title: 'Maps shown in this video',
      description: 'Adds "Shop this map" links under the video. Pick up to 3.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'product' }, { type: 'bundle' }],
          options: { disableNew: true },
        }),
      ],
      validation: (rule) => rule.max(3).unique(),
    }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', platform: 'platform', date: 'publishedAt', featured: 'featured', media: 'coverImage' },
    prepare: ({ title, platform, date, featured, media }) => ({
      title,
      subtitle: [platform ? platformName(platform) : null, date, featured ? '★ featured' : null].filter(Boolean).join(' · '),
      media,
    }),
  },
});
