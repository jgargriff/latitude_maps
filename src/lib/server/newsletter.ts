// The one place that talks to the newsletter service.
// Today that's Kit. To switch to another service later, add it here and
// change NEWSLETTER_PROVIDER in Vercel; nothing else on the site changes.
//
// Vercel settings:
//   NEWSLETTER_PROVIDER = kit
//   NEWSLETTER_API_KEY  = your Kit V4 API key (starts with kit_)   ← secret
//   NEWSLETTER_LIST_ID  = your Kit form ID (the number in the form's web address)

export type SubscribeResult =
  | { ok: true; alreadySubscribed?: boolean }
  | { ok: false; reason: 'not-configured' | 'invalid-email' | 'provider-error' };

export interface SubscribeInput {
  email: string;
  /** The page they signed up from, for your own records in Kit. */
  referrer?: string;
}

function setting(name: string): string | undefined {
  const value = process.env[name] ?? ((import.meta.env ?? {}) as Record<string, string | undefined>)[name];
  return value?.trim() || undefined;
}

// ── Kit ────────────────────────────────────────────────────────────────────
// 1. Create (or find) the subscriber as "inactive" so they must confirm.
// 2. Add them to your form. Kit then sends the form's confirmation
//    ("incentive") email, and they become active once they click it.
async function subscribeWithKit(input: SubscribeInput, apiKey: string, formId: string): Promise<SubscribeResult> {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Kit-Api-Key': apiKey };
  const doubleOptIn = setting('NEWSLETTER_DOUBLE_OPT_IN') !== 'false';

  const create = await fetch('https://api.kit.com/v4/subscribers', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email_address: input.email, ...(doubleOptIn ? { state: 'inactive' } : {}) }),
  });
  if (create.status === 422) return { ok: false, reason: 'invalid-email' };
  if (!create.ok) {
    console.error('[newsletter] Kit create subscriber failed', create.status, await create.text().catch(() => ''));
    return { ok: false, reason: 'provider-error' };
  }

  const add = await fetch(`https://api.kit.com/v4/forms/${encodeURIComponent(formId)}/subscribers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email_address: input.email, ...(input.referrer ? { referrer: input.referrer } : {}) }),
  });
  if (add.status === 422) return { ok: false, reason: 'invalid-email' };
  if (!add.ok) {
    console.error('[newsletter] Kit add to form failed', add.status, await add.text().catch(() => ''));
    return { ok: false, reason: 'provider-error' };
  }
  // 200 means they were already on this form.
  return { ok: true, alreadySubscribed: add.status === 200 };
}

export async function subscribe(input: SubscribeInput): Promise<SubscribeResult> {
  const provider = (setting('NEWSLETTER_PROVIDER') ?? 'kit').toLowerCase();
  const apiKey = setting('NEWSLETTER_API_KEY');
  const listId = setting('NEWSLETTER_LIST_ID');
  if (!apiKey || !listId) return { ok: false, reason: 'not-configured' };

  try {
    switch (provider) {
      case 'kit':
        return await subscribeWithKit(input, apiKey, listId);
      default:
        console.error(`[newsletter] Unknown NEWSLETTER_PROVIDER "${provider}"`);
        return { ok: false, reason: 'not-configured' };
    }
  } catch (err) {
    console.error('[newsletter] request failed', err);
    return { ok: false, reason: 'provider-error' };
  }
}

// ── Checking the form ──────────────────────────────────────────────────────
export const EMAIL_PATTERN = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
/** Real people take a moment to type; bots usually submit instantly. */
export const MIN_FILL_MS = 1500;

export type SignupCheck =
  | { action: 'subscribe'; email: string; referrer?: string }
  | { action: 'pretend' } // looks like a bot: say "thanks" but do nothing
  | { action: 'reject'; message: string };

/** Validate a signup from the browser, including the spam checks. */
export function checkSignup(body: unknown, now = Date.now()): SignupCheck {
  const b = (body ?? {}) as Record<string, unknown>;
  // Honeypot: a field people can't see. Only bots fill it in.
  if (typeof b.website === 'string' && b.website.trim() !== '') return { action: 'pretend' };
  const startedAt = Number(b.startedAt);
  if (Number.isFinite(startedAt) && now - startedAt < MIN_FILL_MS) return { action: 'pretend' };

  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { action: 'reject', message: 'Please enter a valid email address.' };
  }
  if (b.consent !== true) {
    return { action: 'reject', message: 'Please tick the box to agree to receive emails.' };
  }
  const referrer = typeof b.page === 'string' && b.page.startsWith('/') ? b.page.slice(0, 200) : undefined;
  return { action: 'subscribe', email, referrer };
}
