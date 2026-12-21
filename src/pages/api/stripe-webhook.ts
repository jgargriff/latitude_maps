// POST /api/stripe-webhook: Stripe calls this after each payment.
// It checks the message really came from Stripe (signature), then records
// the paid order in Sanity. Receipts and "you made a sale" emails are sent
// by Stripe itself (switched on in the Stripe dashboard).
import type { APIRoute } from 'astro';
import type Stripe from 'stripe';
import { requireEnv } from '../../lib/server/env';
import { recordOrder, recordRefund, retrieveFullSession } from '../../lib/server/orders';
import { getStripe } from '../../lib/server/stripe';

export const prerender = false;

const HANDLED: Stripe.Event.Type[] = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  // Refunds made in the Stripe dashboard update the order's status.
  'charge.refunded',
];

export const POST: APIRoute = async ({ request }) => {
  const signature = request.headers.get('stripe-signature');
  if (!signature) return new Response('Missing signature', { status: 400 });

  // The signature check needs the exact text Stripe sent, so read it raw.
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = await getStripe().webhooks.constructEventAsync(payload, signature, requireEnv('STRIPE_WEBHOOK_SECRET'));
  } catch (err) {
    console.error('[stripe-webhook] signature check failed', err instanceof Error ? err.message : err);
    return new Response('Invalid signature', { status: 400 });
  }

  if (!HANDLED.includes(event.type)) {
    return new Response(JSON.stringify({ received: true, ignored: event.type }), { status: 200 });
  }

  if (event.type === 'charge.refunded') {
    try {
      const result = await recordRefund(event.data.object, new Date(event.created * 1000));
      console.info('[stripe-webhook] refund', JSON.stringify(result));
      return new Response(JSON.stringify({ received: true, ...result }), { status: 200 });
    } catch (err) {
      console.error('[stripe-webhook] failed to record refund', err);
      return new Response('Could not record refund', { status: 500 });
    }
  }

  try {
    const { id: sessionId } = event.data.object as Stripe.Checkout.Session;
    const session = await retrieveFullSession(sessionId);

    // Bank payments can "complete" before the money arrives; wait for the follow-up event.
    if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
      return new Response(JSON.stringify({ received: true, waiting: session.payment_status }), { status: 200 });
    }

    const result = await recordOrder(session);
    console.info(`[stripe-webhook] ${result.created ? 'recorded' : 'already had'} ${result.id}`);
    return new Response(JSON.stringify({ received: true, ...result }), { status: 200 });
  } catch (err) {
    // A 500 makes Stripe try again later (for up to 3 days), so no order is lost.
    console.error('[stripe-webhook] failed to record order', err);
    return new Response('Could not record order', { status: 500 });
  }
};
