// Turns a cart from the browser into Stripe line items.
//
// The browser only tells us WHICH products, options and how many. Every price,
// name and stock status is looked up fresh from Sanity here on the server, so
// nobody can change a price by editing the page or the request.
import type Stripe from 'stripe';
import { hasImage, imageUrl } from '../sanity/image';
import { shippingFor, type ShippingSettings } from '../shipping';
import type { LiveItem } from './sanity';
import { TAX_CODES, toCents } from './stripe';

export const MAX_QUANTITY = 10;
export const MAX_LINES = 30;

export interface CartRequestLine {
  id: string;
  variant?: string | null;
  quantity: number;
}

export interface CheckoutProblem {
  id: string;
  name?: string;
  reason: 'missing' | 'sold-out' | 'option-missing';
}

/** Check the shape of what the browser sent. Returns cleaned lines or an error message. */
export function parseCartRequest(body: unknown): { lines: CartRequestLine[] } | { error: string } {
  const items = (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length === 0) return { error: 'Your cart is empty.' };
  if (items.length > MAX_LINES) return { error: 'Too many different items in one order.' };

  const merged = new Map<string, CartRequestLine>();
  for (const raw of items) {
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id : '';
    const variant = typeof item.variant === 'string' && item.variant ? item.variant : null;
    const quantity = Number(item.quantity);
    // Only plain published IDs (no "drafts." or other private paths).
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(id)) return { error: 'Something in your cart is not valid.' };
    if (variant && !/^[A-Za-z0-9_-]{1,64}$/.test(variant)) return { error: 'Something in your cart is not valid.' };
    if (!Number.isInteger(quantity) || quantity < 1) return { error: 'Quantities must be whole numbers.' };

    const key = `${id}:${variant ?? ''}`;
    const existing = merged.get(key);
    const total = Math.min(MAX_QUANTITY, (existing?.quantity ?? 0) + quantity);
    merged.set(key, { id, variant, quantity: total });
  }
  return { lines: [...merged.values()] };
}

/** Build Stripe line items and the shipping option from live data. */
export function buildCheckout(
  lines: CartRequestLine[],
  liveItems: LiveItem[],
  settings: ShippingSettings | null,
): {
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
  shippingOption: Stripe.Checkout.SessionCreateParams.ShippingOption;
  subtotal: number;
  problems: CheckoutProblem[];
} {
  const byId = new Map(liveItems.map((item) => [item._id, item]));
  const problems: CheckoutProblem[] = [];
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  let subtotalCents = 0;

  for (const line of lines) {
    const item = byId.get(line.id);
    if (!item) {
      problems.push({ id: line.id, reason: 'missing' });
      continue;
    }

    const hasVariants = item._type === 'product' && (item.variants?.length ?? 0) > 0;
    const variant = hasVariants ? item.variants?.find((v) => v._key === line.variant) : undefined;
    if (hasVariants && !variant) {
      problems.push({ id: line.id, name: item.name, reason: 'option-missing' });
      continue;
    }
    if (item.inStock === false || variant?.inStock === false) {
      problems.push({ id: line.id, name: item.name, reason: 'sold-out' });
      continue;
    }

    const price = variant?.price ?? item.price;
    const unitAmount = toCents(price);
    subtotalCents += unitAmount * line.quantity;

    lineItems.push({
      quantity: line.quantity,
      price_data: {
        currency: 'usd',
        unit_amount: unitAmount,
        tax_behavior: 'exclusive',
        product_data: {
          name: variant ? `${item.name} (${variant.name})` : item.name,
          tax_code: TAX_CODES.goods,
          ...(hasImage(item.photo) ? { images: [imageUrl(item.photo, 600)] } : {}),
          metadata: {
            sanityId: item._id,
            sanityType: item._type,
            ...(variant ? { variantKey: variant._key, variantName: variant.name } : {}),
          },
        },
      },
    });
  }

  const subtotal = subtotalCents / 100;
  const quote = shippingFor(subtotal, settings);
  const estimate =
    quote.minDays || quote.maxDays
      ? {
          delivery_estimate: {
            ...(quote.minDays ? { minimum: { unit: 'business_day' as const, value: quote.minDays } } : {}),
            ...(quote.maxDays ? { maximum: { unit: 'business_day' as const, value: quote.maxDays } } : {}),
          },
        }
      : {};

  const shippingOption: Stripe.Checkout.SessionCreateParams.ShippingOption = {
    shipping_rate_data: {
      type: 'fixed_amount',
      display_name: quote.name,
      fixed_amount: { amount: toCents(quote.amount), currency: 'usd' },
      tax_behavior: 'exclusive',
      tax_code: TAX_CODES.shipping,
      ...estimate,
    },
  };

  return { lineItems, shippingOption, subtotal, problems };
}

/** A friendly message listing what's wrong with the cart. */
export function describeProblems(problems: CheckoutProblem[]): string {
  const names = (reason: CheckoutProblem['reason']) =>
    problems
      .filter((p) => p.reason === reason)
      .map((p) => p.name ?? 'An item')
      .join(', ');
  const parts = [
    names('missing') && 'Some items are no longer available.',
    names('sold-out') && `Sold out: ${names('sold-out')}.`,
    names('option-missing') && `Please pick an option for: ${names('option-missing')}.`,
  ].filter(Boolean);
  return `${parts.join(' ')} Please update your cart and try again.`;
}
