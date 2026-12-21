// Turns a paid Stripe Checkout session into an order record in Sanity.
import type Stripe from 'stripe';
import { getStripe, toDollars } from './stripe';
import { getWriteClient } from './sanity';

/**
 * Fetch a session with everything needed to describe the order.
 * Stripe allows at most 4 levels of "expand", so the discount code's name is
 * looked up separately.
 */
export async function retrieveFullSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['line_items.data.price.product', 'shipping_cost.shipping_rate', 'total_details.breakdown', 'payment_intent'],
  });

  const discount = session.total_details?.breakdown?.discounts?.[0]?.discount;
  if (discount && typeof discount.promotion_code === 'string') {
    try {
      discount.promotion_code = await stripe.promotionCodes.retrieve(discount.promotion_code);
    } catch (err) {
      // Not important enough to fail the order over.
      console.warn('[orders] could not look up promotion code', err instanceof Error ? err.message : err);
    }
  }
  return session;
}

/** Short, readable order number, e.g. LM-4F7K2Q9A. */
export function orderNumber(session: Pick<Stripe.Checkout.Session, 'id'>): string {
  return `LM-${session.id.slice(-8).toUpperCase()}`;
}

export function summarizeSession(session: Stripe.Checkout.Session) {
  const shipping = session.collected_information?.shipping_details;
  const customer = session.customer_details;
  const rate = session.shipping_cost?.shipping_rate;
  const promo = session.total_details?.breakdown?.discounts?.[0]?.discount?.promotion_code;
  const paymentIntent =
    typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;

  const items = (session.line_items?.data ?? []).map((line) => {
    const product = line.price?.product;
    const metadata = product && typeof product === 'object' && !product.deleted ? product.metadata : {};
    return {
      name: line.description ?? 'Item',
      quantity: line.quantity ?? 1,
      unitPrice: toDollars(line.price?.unit_amount),
      lineTotal: toDollars(line.amount_subtotal),
      sanityId: metadata?.sanityId,
      variantKey: metadata?.variantKey,
    };
  });

  return {
    orderNumber: orderNumber(session),
    paid: session.payment_status === 'paid' || session.payment_status === 'no_payment_required',
    createdAt: new Date(session.created * 1000).toISOString(),
    customerName: customer?.name ?? shipping?.name ?? undefined,
    firstName: (customer?.name ?? shipping?.name ?? '').split(' ')[0] || undefined,
    email: customer?.email ?? undefined,
    phone: customer?.phone ?? undefined,
    shippingAddress: shipping
      ? {
          name: shipping.name ?? undefined,
          line1: shipping.address?.line1 ?? undefined,
          line2: shipping.address?.line2 ?? undefined,
          city: shipping.address?.city ?? undefined,
          state: shipping.address?.state ?? undefined,
          postalCode: shipping.address?.postal_code ?? undefined,
          country: shipping.address?.country ?? undefined,
        }
      : undefined,
    items,
    subtotal: toDollars(session.amount_subtotal),
    discount: toDollars(session.total_details?.amount_discount),
    shipping: toDollars(session.total_details?.amount_shipping ?? session.shipping_cost?.amount_total),
    shippingMethod: rate && typeof rate === 'object' ? (rate.display_name ?? undefined) : undefined,
    tax: toDollars(session.total_details?.amount_tax),
    total: toDollars(session.amount_total),
    promoCode: promo && typeof promo === 'object' ? promo.code : undefined,
    paymentIntent,
    livemode: session.livemode,
  };
}

/** Save the order in Sanity. Safe to call twice for the same session (Stripe can resend). */
export async function recordOrder(session: Stripe.Checkout.Session): Promise<{ created: boolean; id: string }> {
  const s = summarizeSession(session);
  // "orders." keeps the document private, even though the dataset is public.
  const id = `orders.${session.id}`;
  const dashboard = `https://dashboard.stripe.com/${s.livemode ? '' : 'test/'}payments/${s.paymentIntent ?? ''}`;

  const client = getWriteClient();
  const existing = await client.getDocument(id);
  if (existing) return { created: false, id };

  await client.createIfNotExists({
    _id: id,
    _type: 'order',
    orderNumber: s.orderNumber,
    createdAt: s.createdAt,
    status: 'paid',
    customerName: s.customerName,
    email: s.email,
    phone: s.phone,
    shippingAddress: s.shippingAddress,
    items: s.items.map((item, index) => ({
      _key: `item${index}`,
      _type: 'orderItem',
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      ...(item.sanityId ? { product: { _type: 'reference', _ref: item.sanityId, _weak: true } } : {}),
      ...(item.variantKey ? { variantKey: item.variantKey } : {}),
    })),
    subtotal: s.subtotal,
    discount: s.discount,
    shipping: s.shipping,
    shippingMethod: s.shippingMethod,
    tax: s.tax,
    total: s.total,
    promoCode: s.promoCode,
    stripeLink: s.paymentIntent ? dashboard : undefined,
    stripeSessionId: session.id,
    stripePaymentIntent: s.paymentIntent,
    testMode: !s.livemode,
  });
  return { created: true, id };
}

// ── Refunds ─────────────────────────────────────────────────────────────────

export type RefundStatus = 'paid' | 'partially refunded' | 'refunded';

/** Order status from a Stripe charge's refund state. */
export function refundStatusFor(charge: Pick<Stripe.Charge, 'amount' | 'amount_refunded' | 'refunded'>): RefundStatus {
  if (charge.refunded || charge.amount_refunded >= charge.amount) return 'refunded';
  if (charge.amount_refunded > 0) return 'partially refunded';
  return 'paid';
}

/**
 * Mark the matching order as refunded (fully or partly) after a refund in Stripe.
 * If the order was never saved (for example the first webhook failed), it's saved first.
 * Payments that didn't come from the website are ignored.
 */
export async function recordRefund(
  charge: Stripe.Charge,
  refundedAt: Date,
): Promise<{ id?: string; status?: RefundStatus; ignored?: string }> {
  const paymentIntent = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntent) return { ignored: 'no payment intent' };

  const client = getWriteClient();
  let id: string | null = await client.fetch(
    '*[_type == "order" && stripePaymentIntent == $paymentIntent][0]._id',
    { paymentIntent },
  );

  if (!id) {
    const { data } = await getStripe().checkout.sessions.list({ payment_intent: paymentIntent, limit: 1 });
    const session = data[0];
    if (!session || session.metadata?.source !== 'latitude-maps-website') return { ignored: 'not a website order' };
    id = (await recordOrder(await retrieveFullSession(session.id))).id;
  }

  const status = refundStatusFor(charge);
  await client
    .patch(id)
    .set({ status, amountRefunded: toDollars(charge.amount_refunded), refundedAt: refundedAt.toISOString() })
    .commit();
  return { id, status };
}
