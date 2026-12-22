// POST /api/wholesale-inquiry: the form on /wholesale sends here.
// Checks the answers and the spam traps, saves the inquiry in Sanity (private)
// and emails it to you through Resend. Keys never leave the server.
import type { APIRoute } from 'astro';
import { liveClient } from '../../lib/server/sanity';
import { checkInquiry, emailInquiry, interestChoices, saveInquiry } from '../../lib/server/wholesale';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function categoryNames(): Promise<string[]> {
  if (process.env.SANITY_FIXTURES === '1') {
    const { default: sample } = await import('../../../scripts/fixtures/catalog-sample.json');
    return (sample as { categories: { name: string }[] }).categories.map((c) => c.name);
  }
  try {
    return await liveClient.fetch<string[]>(`*[_type == "category" && defined(name)].name`);
  } catch {
    return [];
  }
}

export const POST: APIRoute = async ({ request, url, site }) => {
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'Not allowed.' }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Something went wrong. Please try again.' }, 400);
  }

  const check = checkInquiry(body, interestChoices(await categoryNames()));
  if (check.action === 'pretend') return json({ ok: true });
  if (check.action === 'reject') return json({ error: check.message, field: check.field }, 400);

  const studioUrl = new URL('/studio#/structure/inquiries', site ?? url.origin).href;
  const emailSent = await emailInquiry(check.inquiry, studioUrl);
  const savedId = await saveInquiry(check.inquiry, emailSent);

  if (!emailSent && !savedId) {
    return json(
      { error: 'Sorry, we couldn’t send your inquiry just now. Please try again in a few minutes, or reach us through the Contact page.' },
      502,
    );
  }
  return json({ ok: true });
};
