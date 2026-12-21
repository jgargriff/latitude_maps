// POST /api/checkout: creates a Stripe Checkout session for the cart and
// returns its address. Runs on the server (not built ahead of time).
import type { APIRoute } from 'astro';
import { buildCheckout, describeProblems, parseCartRequest } from '../../lib/server/checkout';
import { fetchLiveItems, fetchLiveSettings } from '../../lib/server/sanity';
import { getStripe } from '../../lib/server/stripe';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request, url }) => {
  // Only accept requests from this website's own pages.
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'Not allowed.' }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Your cart could not be read. Please refresh and try again.' }, 400);
  }

  const parsed = parseCartRequest(body);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  try {
    // Fresh prices, stock and shipping rules from Sanity.
    const [liveItems, settings] = await Promise.all([
      fetchLiveItems(parsed.lines.map((l) => l.id)),
      fetchLiveSettings(),
    ]);
    const { lineItems, shippingOption, problems } = buildCheckout(parsed.lines, liveItems, settings);
    if (problems.length) return json({ error: describeProblems(problems), problems }, 409);

    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      // Sales tax worked out by Stripe Tax from the shipping address.
      automatic_tax: { enabled: true },
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: [shippingOption],
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      // Card, Apple Pay, Google Pay and Link are switched on in the Stripe dashboard
      // (Settings → Payment methods), so no list of payment methods here.
      success_url: `${url.origin}/order/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${url.origin}/cart?canceled=1`,
      metadata: { source: 'latitude-maps-website' },
    });

    if (!session.url) throw new Error('Stripe did not return a checkout address.');
    return json({ url: session.url });
  } catch (err) {
    console.error('[checkout] failed', err);
    const missingKey = err instanceof Error && err.message.startsWith('Missing ');
    return json(
      {
        error: missingKey
          ? 'Checkout is not set up yet (missing Stripe key).'
          : 'Sorry, checkout is not working right now. Please try again in a moment.',
      },
      500,
    );
  }
};
