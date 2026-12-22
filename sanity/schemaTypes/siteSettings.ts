import { CogIcon } from '@sanity/icons/Cog';
import { defineField, defineType } from 'sanity';

// One single "Site settings" page in the Studio (there's only ever one).
export const SITE_SETTINGS_ID = 'siteSettings';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  groups: [
    { name: 'cart', title: 'Cart', default: true },
    { name: 'shipping', title: 'Shipping' },
    { name: 'wholesale', title: 'Wholesale' },
  ],
  fields: [
    defineField({
      name: 'cartSuggestion',
      title: 'Cart suggestion',
      description:
        'One product shown inside the cart as "You might also like". It\'s hidden automatically if it\'s already in the cart. Leave empty to show nothing.',
      type: 'reference',
      to: [{ type: 'product' }],
      group: 'cart',
      options: { disableNew: true },
      initialValue: { _ref: 'product-colorado' },
    }),
    defineField({
      name: 'shippingName',
      title: 'Shipping name (required)',
      description: 'What customers see at checkout, e.g. "Standard shipping".',
      type: 'string',
      group: 'shipping',
      initialValue: 'Standard shipping',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'shippingRate',
      title: 'Flat shipping rate in USD (required)',
      description: 'Charged on every order below the free-shipping amount, e.g. 15.',
      type: 'number',
      group: 'shipping',
      initialValue: 15,
      validation: (rule) => rule.required().min(0).precision(2),
    }),
    defineField({
      name: 'freeShippingOver',
      title: 'Free shipping on orders of (USD)',
      description:
        'Orders whose items add up to this amount or more ship free. This is before tax and before any discount code (e.g. 100). Leave empty to never offer free shipping.',
      type: 'number',
      group: 'shipping',
      initialValue: 100,
      validation: (rule) => rule.min(0).precision(2),
    }),
    defineField({
      name: 'deliveryMinDays',
      title: 'Delivery estimate: fewest business days',
      description: 'Optional. Shown at checkout as "Arrives in 5–8 business days". Leave both empty to hide.',
      type: 'number',
      group: 'shipping',
      validation: (rule) => rule.min(1).integer(),
    }),
    defineField({
      name: 'deliveryMaxDays',
      title: 'Delivery estimate: most business days',
      type: 'number',
      group: 'shipping',
      validation: (rule) =>
        rule
          .min(1)
          .integer()
          .custom((max, context) => {
            const min = (context.document as { deliveryMinDays?: number } | undefined)?.deliveryMinDays;
            if (typeof max === 'number' && typeof min === 'number' && max < min) {
              return 'Should be the same as or more than the fewest days.';
            }
            return true;
          }),
    }),

    // ── Wholesale (shown on /wholesale and the line sheet) ──
    defineField({
      name: 'wholesaleDiscount',
      title: 'Wholesale discount (% off the price)',
      description:
        'E.g. 50 means shops pay half the price. Used for any product without its own wholesale price, and shown on the Wholesale page.',
      type: 'number',
      group: 'wholesale',
      initialValue: 50,
      validation: (rule) => rule.min(0).max(90).precision(1),
    }),
    defineField({
      name: 'wholesaleOpeningMinimum',
      title: 'Opening order minimum (USD)',
      description: 'The smallest first order, at wholesale prices, e.g. 250. Leave empty for no minimum.',
      type: 'number',
      group: 'wholesale',
      initialValue: 250,
      validation: (rule) => rule.min(0).precision(2),
    }),
    defineField({
      name: 'wholesaleReorderMinimum',
      title: 'Reorder minimum (USD)',
      description: 'The smallest repeat order, e.g. 150. Leave empty for no minimum.',
      type: 'number',
      group: 'wholesale',
      initialValue: 150,
      validation: (rule) => rule.min(0).precision(2),
    }),
    defineField({
      name: 'wholesalePaymentTerms',
      title: 'Payment terms',
      description: 'One or two plain sentences.',
      type: 'text',
      rows: 2,
      group: 'wholesale',
      initialValue: 'First order paid by card or bank transfer before it ships. Net 30 invoicing for repeat accounts.',
    }),
    defineField({
      name: 'wholesaleLeadTime',
      title: 'Lead time',
      description: 'How long from order to shipping.',
      type: 'text',
      rows: 2,
      group: 'wholesale',
      initialValue: 'Made to order. Most orders ship in 2–3 weeks; large orders may take longer.',
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});
