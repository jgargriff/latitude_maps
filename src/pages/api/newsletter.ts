// POST /api/newsletter: every newsletter signup form on the site sends here.
// Checks the email, the consent box and the spam traps, then passes the
// email to the newsletter service (Kit). The API key never leaves the server.
import type { APIRoute } from 'astro';
import { checkSignup, subscribe } from '../../lib/server/newsletter';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request, url, site }) => {
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'Not allowed.' }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Something went wrong. Please try again.' }, 400);
  }

  const check = checkSignup(body);
  if (check.action === 'pretend') return json({ ok: true, message: 'Thanks! Check your inbox to confirm.' });
  if (check.action === 'reject') return json({ error: check.message }, 400);

  const result = await subscribe({
    email: check.email,
    referrer: check.referrer ? new URL(check.referrer, site ?? url.origin).href : undefined,
  });

  if (result.ok) {
    return json({
      ok: true,
      message: result.alreadySubscribed
        ? 'You’re already on the list. Thanks for being here!'
        : 'Thanks! Check your inbox and click the link to confirm.',
    });
  }
  if (result.reason === 'invalid-email') return json({ error: 'Please enter a valid email address.' }, 400);
  if (result.reason === 'not-configured') {
    return json({ error: 'Newsletter signup isn’t switched on yet. Please check back soon.' }, 503);
  }
  return json({ error: 'Sorry, we couldn’t sign you up just now. Please try again in a moment.' }, 502);
};
