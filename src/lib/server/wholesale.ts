// Server-only wholesale code:
//   1. Checking, saving and emailing wholesale inquiries (form on /wholesale)
//   2. The password lock on the line sheet
//   3. Loading products with wholesale prices for the line sheet and PDF
//
// Vercel settings (see docs/wholesale.md):
//   RESEND_API_KEY                 your Resend API key (starts with re_)    ← secret
//   WHOLESALE_NOTIFY_EMAIL         where inquiry emails go (your inbox)
//   WHOLESALE_FROM_EMAIL           optional, e.g. "Latitude Maps <wholesale@latitudemaps.com>"
//                                  once latitudemaps.com is verified in Resend
//   WHOLESALE_LINE_SHEET_PASSWORD  the password you give approved shops     ← secret
//   SANITY_API_WRITE_TOKEN         already set (saves inquiries like orders)
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { SanityPhoto } from '../sanity/types';
import {
  CUSTOM_INTEREST,
  QUANTITY_OPTIONS,
  STORE_TYPES,
  wholesalePrice,
  wholesaleTerms,
  type WholesaleSettings,
  type WholesaleTerms,
} from '../wholesale';
import { EMAIL_PATTERN } from './newsletter';
import { getWriteClient, liveClient } from './sanity';

function setting(name: string): string | undefined {
  const value = process.env[name] ?? ((import.meta.env ?? {}) as Record<string, string | undefined>)[name];
  return value?.trim() || undefined;
}

// ── 1. Inquiries ───────────────────────────────────────────────────────────

/** Real people take a while to fill in a 10-field form; bots don't. */
export const INQUIRY_MIN_FILL_MS = 3000;

export interface Inquiry {
  businessName: string;
  contactName: string;
  email: string;
  phone?: string;
  website?: string;
  storeType: string;
  location: string;
  productsOfInterest: string[];
  estimatedQuantity?: string;
  message?: string;
}

export type InquiryCheck =
  | { action: 'save'; inquiry: Inquiry }
  | { action: 'pretend' } // looks like a bot: say thanks, do nothing
  | { action: 'reject'; message: string; field?: string };

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const longText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim().slice(0, max) : '';

/** Validate a wholesale inquiry from the browser, including the spam checks. */
export function checkInquiry(body: unknown, allowedInterests: string[], now = Date.now()): InquiryCheck {
  const b = (body ?? {}) as Record<string, unknown>;
  // Honeypot: a field people can't see ("fax number"). Only bots fill it in.
  if (typeof b.fax === 'string' && b.fax.trim() !== '') return { action: 'pretend' };
  const startedAt = Number(b.startedAt);
  if (Number.isFinite(startedAt) && now - startedAt < INQUIRY_MIN_FILL_MS) return { action: 'pretend' };

  const businessName = text(b.businessName, 120);
  const contactName = text(b.contactName, 120);
  const email = text(b.email, 254).toLowerCase();
  const phone = text(b.phone, 40);
  let website = text(b.website, 200);
  const storeType = text(b.storeType, 60);
  const location = text(b.location, 120);
  const estimatedQuantity = text(b.estimatedQuantity, 40);
  const message = longText(b.message, 3000);
  const interests = Array.isArray(b.productsOfInterest) ? b.productsOfInterest : [];
  const productsOfInterest = [...new Set(interests.filter((i): i is string => typeof i === 'string'))].filter((i) =>
    allowedInterests.includes(i),
  );

  if (!businessName) return { action: 'reject', field: 'businessName', message: 'Please enter your business name.' };
  if (!contactName) return { action: 'reject', field: 'contactName', message: 'Please enter your name.' };
  if (!EMAIL_PATTERN.test(email)) return { action: 'reject', field: 'email', message: 'Please enter a valid email address.' };
  if (!(STORE_TYPES as readonly string[]).includes(storeType)) {
    return { action: 'reject', field: 'storeType', message: 'Please choose your type of store.' };
  }
  if (!location) return { action: 'reject', field: 'location', message: 'Please enter your city and state.' };
  if (estimatedQuantity && !(QUANTITY_OPTIONS as readonly string[]).includes(estimatedQuantity)) {
    return { action: 'reject', field: 'estimatedQuantity', message: 'Please choose an estimated quantity.' };
  }
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  if (website) {
    try {
      const url = new URL(website);
      if (!url.hostname.includes('.')) throw new Error('no dot');
    } catch {
      return { action: 'reject', field: 'website', message: 'Please check your website address, or leave it empty.' };
    }
  }

  return {
    action: 'save',
    inquiry: {
      businessName,
      contactName,
      email,
      ...(phone ? { phone } : {}),
      ...(website ? { website } : {}),
      storeType,
      location,
      productsOfInterest,
      ...(estimatedQuantity ? { estimatedQuantity } : {}),
      ...(message ? { message } : {}),
    },
  };
}

/** Everything a shop can tick under "Products of interest". */
export function interestChoices(categoryNames: string[]): string[] {
  return [...categoryNames, CUSTOM_INTEREST];
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function inquiryRows(i: Inquiry): [string, string][] {
  return [
    ['Business', i.businessName],
    ['Contact', i.contactName],
    ['Email', i.email],
    ['Phone', i.phone ?? '—'],
    ['Website', i.website ?? '—'],
    ['Store type', i.storeType],
    ['City / state', i.location],
    ['Interested in', i.productsOfInterest.join(', ') || '—'],
    ['Estimated quantity', i.estimatedQuantity ?? '—'],
  ];
}

/** The email you receive for each inquiry (Resend's API format). */
export function inquiryEmail(i: Inquiry, opts: { to: string; from: string; studioUrl?: string }) {
  const rows = inquiryRows(i);
  const subject = `Wholesale inquiry: ${i.businessName} (${i.location})`.slice(0, 200);
  const textBody = [
    `New wholesale inquiry from ${i.businessName}.`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'Message:',
    i.message ?? '—',
    '',
    `Reply to this email to answer ${i.contactName} directly.`,
    ...(opts.studioUrl ? [`Saved in the Studio: ${opts.studioUrl}`] : []),
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#2b2e30;line-height:1.5">
<p><strong>New wholesale inquiry from ${escapeHtml(i.businessName)}.</strong></p>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#5a5e60;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`,
    )
    .join('')}</table>
<p style="color:#5a5e60;margin-bottom:4px">Message</p>
<p style="white-space:pre-wrap;margin-top:0">${escapeHtml(i.message ?? '—')}</p>
<p style="color:#5a5e60">Reply to this email to answer ${escapeHtml(i.contactName)} directly.${
    opts.studioUrl ? ` <a href="${escapeHtml(opts.studioUrl)}">Open wholesale inquiries in the Studio</a>.` : ''
  }</p></div>`;
  return { from: opts.from, to: [opts.to], reply_to: i.email, subject, text: textBody, html };
}

/** Sends the inquiry to your inbox through Resend. Returns true if sent. */
export async function emailInquiry(i: Inquiry, studioUrl?: string): Promise<boolean> {
  const apiKey = setting('RESEND_API_KEY');
  const to = setting('WHOLESALE_NOTIFY_EMAIL');
  if (!apiKey || !to) {
    console.error('[wholesale] Inquiry email not sent: add RESEND_API_KEY and WHOLESALE_NOTIFY_EMAIL in Vercel.');
    return false;
  }
  // Until latitudemaps.com is verified in Resend, its test address can only
  // send to the email you signed up to Resend with, which is all we need here.
  const from = setting('WHOLESALE_FROM_EMAIL') ?? 'Latitude Maps website <onboarding@resend.dev>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiryEmail(i, { to, from, studioUrl })),
    });
    if (!res.ok) {
      console.error('[wholesale] Resend refused the email', res.status, await res.text().catch(() => ''));
      return false;
    }
    return true;
  } catch (err) {
    console.error('[wholesale] Could not reach Resend', err);
    return false;
  }
}

/** Saves the inquiry in Sanity as a private document. Returns its ID, or null. */
export async function saveInquiry(i: Inquiry, emailSent: boolean): Promise<string | null> {
  if (!setting('SANITY_API_WRITE_TOKEN')) {
    console.error('[wholesale] Inquiry not saved: SANITY_API_WRITE_TOKEN is missing.');
    return null;
  }
  try {
    const doc = await getWriteClient().create({
      _id: `inquiries.${randomUUID()}`,
      _type: 'inquiry',
      status: 'new',
      submittedAt: new Date().toISOString(),
      ...i,
      emailSent,
    });
    return doc._id;
  } catch (err) {
    console.error('[wholesale] Could not save the inquiry in Sanity', err);
    return null;
  }
}

// ── 2. Line sheet password ─────────────────────────────────────────────────

export const LINE_SHEET_COOKIE = 'lm_line_sheet';
export const LINE_SHEET_COOKIE_DAYS = 30;

export function lineSheetPassword(): string | undefined {
  return setting('WHOLESALE_LINE_SHEET_PASSWORD');
}

/** What the cookie holds: a fingerprint of the password, never the password. */
export function lineSheetToken(password: string): string {
  return createHmac('sha256', password).update('latitude-maps-line-sheet-v1').digest('base64url');
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(attempt: string): boolean {
  const password = lineSheetPassword();
  return Boolean(password) && sameText(lineSheetToken(attempt), lineSheetToken(password!));
}

/** True when the visitor's cookie matches today's password. Changing the password signs everyone out. */
export function hasLineSheetAccess(cookieValue: string | undefined): boolean {
  const password = lineSheetPassword();
  return Boolean(password && cookieValue) && sameText(cookieValue!, lineSheetToken(password!));
}

// ── 3. Line sheet data ─────────────────────────────────────────────────────

export interface LineSheetRow {
  key: string;
  productName: string;
  option?: string;
  sku?: string;
  retail: number;
  wholesale: number;
  inStock: boolean;
  dimensions?: string;
  photo?: SanityPhoto | null;
  slug: string;
}

export interface LineSheet {
  groups: { category: string; rows: LineSheetRow[] }[];
  terms: WholesaleTerms;
  rowCount: number;
}

interface RawVariant {
  _key: string;
  name: string;
  price?: number | null;
  wholesalePrice?: number | null;
  sku?: string | null;
  inStock?: boolean | null;
}
interface RawProduct {
  _id: string;
  name: string;
  slug: string;
  category?: { name?: string; sortOrder?: number } | null;
  price?: number | null;
  wholesalePrice?: number | null;
  sku?: string | null;
  inStock?: boolean | null;
  dimensions?: string | null;
  sortOrder?: number | null;
  photo?: SanityPhoto | null;
  variants?: RawVariant[] | null;
}

const LINE_SHEET_QUERY = /* groq */ `{
  "products": *[_type == "product" && defined(slug.current) && defined(price)] {
    _id, name, "slug": slug.current, price, wholesalePrice, sku, inStock, dimensions, sortOrder,
    "category": category->{ name, sortOrder },
    "photo": photos[0]{ alt, crop, hotspot, asset->{ _id, metadata { dimensions } } },
    variants[]{ _key, name, price, wholesalePrice, sku, inStock }
  },
  "settings": *[_id == "siteSettings"][0]{
    wholesaleDiscount, wholesaleOpeningMinimum, wholesaleReorderMinimum, wholesalePaymentTerms, wholesaleLeadTime
  }
}`;

/** Turns products into line sheet rows: one row per product, or per option. */
export function buildLineSheet(products: RawProduct[], settings: WholesaleSettings | null): LineSheet {
  const terms = wholesaleTerms(settings);
  const sorted = [...products].sort(
    (a, b) =>
      (a.category?.sortOrder ?? 100) - (b.category?.sortOrder ?? 100) ||
      (a.category?.name ?? '').localeCompare(b.category?.name ?? '') ||
      (a.sortOrder ?? 100) - (b.sortOrder ?? 100) ||
      a.name.localeCompare(b.name),
  );
  const groups: LineSheet['groups'] = [];
  for (const p of sorted) {
    if (typeof p.price !== 'number') continue;
    const category = p.category?.name ?? 'Other';
    let group = groups.find((g) => g.category === category);
    if (!group) groups.push((group = { category, rows: [] }));
    const base = { productName: p.name, photo: p.photo, slug: p.slug, dimensions: p.dimensions ?? undefined };
    const variants = (p.variants ?? []).filter((v) => typeof v.price === 'number');
    if (variants.length) {
      for (const v of variants) {
        group.rows.push({
          ...base,
          key: `${p._id}:${v._key}`,
          option: v.name,
          sku: v.sku || undefined,
          retail: v.price!,
          wholesale: wholesalePrice(v.price!, v.wholesalePrice, terms.discount),
          inStock: p.inStock !== false && v.inStock !== false,
        });
      }
    } else {
      group.rows.push({
        ...base,
        key: p._id,
        sku: p.sku || undefined,
        retail: p.price,
        wholesale: wholesalePrice(p.price, p.wholesalePrice, terms.discount),
        inStock: p.inStock !== false,
      });
    }
  }
  return { groups, terms, rowCount: groups.reduce((n, g) => n + g.rows.length, 0) };
}

/** Live from Sanity on every visit (published products only), so it's never out of date. */
export async function getLineSheet(): Promise<LineSheet> {
  if (process.env.SANITY_FIXTURES === '1') {
    const { default: sample } = await import('../../../scripts/fixtures/catalog-sample.json');
    const s = sample as unknown as {
      products: (RawProduct & { photos?: SanityPhoto[]; category?: { _id?: string; name?: string } | null })[];
      categories: { _id: string; sortOrder?: number }[];
      settings: WholesaleSettings;
    };
    const order = new Map(s.categories.map((c) => [c._id, c.sortOrder]));
    return buildLineSheet(
      s.products.map((p) => ({
        ...p,
        photo: p.photos?.[0] ?? null,
        category: p.category ? { name: p.category.name, sortOrder: order.get(p.category._id ?? '') } : null,
      })),
      s.settings,
    );
  }
  const data = await liveClient.fetch<{ products: RawProduct[]; settings: WholesaleSettings | null }>(LINE_SHEET_QUERY);
  return buildLineSheet(data.products ?? [], data.settings ?? null);
}
