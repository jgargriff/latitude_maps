import { BasketIcon } from '@sanity/icons/Basket';
import { defineArrayMember, defineField, defineType } from 'sanity';

// Paid orders, written automatically by the Stripe webhook
// (src/pages/api/stripe-webhook.ts). They're read-only in the Studio:
// Stripe is the source of truth for payments, refunds and receipts.
//
// Order IDs start with "orders." which keeps them PRIVATE: even though the
// product data is public, documents on this path can only be read by people
// logged in to the Studio or by the server with a token.
const money = (name: string, title: string) => defineField({ name, title, type: 'number' });

export const order = defineType({
  name: 'order',
  title: 'Order',
  type: 'document',
  icon: BasketIcon,
  readOnly: true,
  fields: [
    defineField({ name: 'orderNumber', title: 'Order number', type: 'string' }),
    defineField({ name: 'createdAt', title: 'Placed', type: 'datetime' }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: { list: ['paid', 'partially refunded', 'refunded'] },
      description: 'Updates automatically when you refund in Stripe (refunds are made in Stripe, not here).',
    }),
    money('amountRefunded', 'Amount refunded (USD)'),
    defineField({ name: 'refundedAt', title: 'Refunded on', type: 'datetime' }),
    defineField({ name: 'customerName', title: 'Customer name', type: 'string' }),
    defineField({ name: 'email', title: 'Email', type: 'string' }),
    defineField({ name: 'phone', title: 'Phone', type: 'string' }),
    defineField({
      name: 'shippingAddress',
      title: 'Ship to',
      type: 'object',
      fields: [
        defineField({ name: 'name', title: 'Name', type: 'string' }),
        defineField({ name: 'line1', title: 'Address line 1', type: 'string' }),
        defineField({ name: 'line2', title: 'Address line 2', type: 'string' }),
        defineField({ name: 'city', title: 'City', type: 'string' }),
        defineField({ name: 'state', title: 'State', type: 'string' }),
        defineField({ name: 'postalCode', title: 'ZIP code', type: 'string' }),
        defineField({ name: 'country', title: 'Country', type: 'string' }),
      ],
    }),
    defineField({
      name: 'items',
      title: 'Items',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'orderItem',
          fields: [
            defineField({ name: 'name', title: 'Product', type: 'string' }),
            defineField({ name: 'quantity', title: 'Quantity', type: 'number' }),
            money('unitPrice', 'Price each (USD)'),
            money('lineTotal', 'Line total (USD)'),
            defineField({
              name: 'product',
              title: 'Product in Sanity',
              type: 'reference',
              to: [{ type: 'product' }, { type: 'bundle' }],
              weak: true,
            }),
            defineField({ name: 'variantKey', title: 'Option', type: 'string', hidden: true }),
          ],
          preview: {
            select: { name: 'name', quantity: 'quantity', total: 'lineTotal' },
            prepare: ({ name, quantity, total }) => ({
              title: `${quantity ?? 1} × ${name}`,
              subtitle: typeof total === 'number' ? `$${total.toFixed(2)}` : undefined,
            }),
          },
        }),
      ],
    }),
    money('subtotal', 'Items subtotal (USD)'),
    money('discount', 'Discount (USD)'),
    money('shipping', 'Shipping (USD)'),
    defineField({ name: 'shippingMethod', title: 'Shipping method', type: 'string' }),
    money('tax', 'Sales tax (USD)'),
    money('total', 'Total paid (USD)'),
    defineField({ name: 'promoCode', title: 'Discount code', type: 'string' }),
    defineField({
      name: 'stripeLink',
      title: 'View in Stripe',
      description: 'Open this payment in your Stripe dashboard (refunds, receipts, customer details).',
      type: 'url',
    }),
    defineField({ name: 'stripeSessionId', title: 'Stripe Checkout session', type: 'string' }),
    defineField({ name: 'stripePaymentIntent', title: 'Stripe payment', type: 'string' }),
    defineField({ name: 'testMode', title: 'Test order', type: 'boolean' }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'createdAt', direction: 'desc' }] }],
  preview: {
    select: {
      number: 'orderNumber',
      name: 'customerName',
      total: 'total',
      createdAt: 'createdAt',
      testMode: 'testMode',
      status: 'status',
    },
    prepare: ({ number, name, total, createdAt, testMode, status }) => ({
      title: `${testMode ? '[TEST] ' : ''}${number ?? 'Order'} · ${name ?? 'Customer'}`,
      subtitle: [
        status && status !== 'paid' ? status.toUpperCase() : null,
        typeof total === 'number' ? `$${total.toFixed(2)}` : null,
        createdAt ? new Date(createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' }) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }),
  },
});
