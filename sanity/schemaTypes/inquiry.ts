import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { defineField, defineType } from 'sanity';

// Wholesale inquiries, added automatically when someone sends the form on
// /wholesale (src/pages/api/wholesale-inquiry.ts). You get an email too.
//
// IDs start with "inquiries." which keeps them PRIVATE, like orders.
// Only "Status" and "Your notes" can be changed. Changes save straight away
// (there's no Publish button for inquiries).
const info = (name: string, title: string, type = 'string') => defineField({ name, title, type, readOnly: true });

export const inquiry = defineType({
  name: 'inquiry',
  title: 'Wholesale inquiry',
  type: 'document',
  icon: EnvelopeIcon,
  liveEdit: true,
  fields: [
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      description: 'For your own tracking.',
      options: { list: ['new', 'replied', 'opened account', 'not a fit'], layout: 'radio', direction: 'horizontal' },
      initialValue: 'new',
    }),
    defineField({ name: 'notes', title: 'Your notes', type: 'text', rows: 3, description: 'Private notes for yourself.' }),
    info('submittedAt', 'Sent', 'datetime'),
    info('businessName', 'Business name'),
    info('contactName', 'Contact name'),
    info('email', 'Email'),
    info('phone', 'Phone'),
    info('website', 'Website'),
    info('storeType', 'Store type'),
    info('location', 'City / state'),
    defineField({ name: 'productsOfInterest', title: 'Products of interest', type: 'array', of: [{ type: 'string' }], readOnly: true }),
    info('estimatedQuantity', 'Estimated quantity'),
    info('message', 'Message', 'text'),
    info('emailSent', 'Email notification sent', 'boolean'),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'submittedAt', direction: 'desc' }] }],
  preview: {
    select: { business: 'businessName', location: 'location', status: 'status', submittedAt: 'submittedAt' },
    prepare: ({ business, location, status, submittedAt }) => ({
      title: `${status === 'new' ? '● ' : ''}${business ?? 'Inquiry'}`,
      subtitle: [location, status, submittedAt ? new Date(submittedAt).toLocaleDateString('en-US') : null]
        .filter(Boolean)
        .join(' · '),
    }),
  },
});
