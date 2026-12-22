// Builds the wholesale line sheet as a PDF (US Letter), from the same data as
// the /wholesale/line-sheet page. Made fresh each time someone downloads it,
// so it always shows current products and prices.
import { createImageUrlBuilder } from '@sanity/image-url';
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { dataset, projectId } from '../../../sanity/env';
import { formatPrice } from '../format';
import { hasImage } from '../sanity/image';
import type { SanityPhoto } from '../sanity/types';
import type { LineSheet } from './wholesale';

const ink = rgb(0x2b / 255, 0x2e / 255, 0x30 / 255);
const soft = rgb(0x5a / 255, 0x5e / 255, 0x60 / 255);
const bronze = rgb(0xa3 / 255, 0x84 / 255, 0x5a / 255);
const bronzeText = rgb(0x7d / 255, 0x60 / 255, 0x38 / 255);
const linen = rgb(0xeb / 255, 0xe4 / 255, 0xd8 / 255);

const PAGE = { width: 612, height: 792 }; // US Letter, in points (72 per inch)
const MARGIN = 40;
const ROW = 58;
const THUMB = 46;
const COLS = { photo: MARGIN, name: MARGIN + 58, sku: 360, retailRight: 470, wholesaleRight: PAGE.width - MARGIN };

const builder = createImageUrlBuilder({ projectId, dataset });

/** A small square JPEG of the photo, from Sanity's image service. */
export function thumbUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(160).height(160).fit('crop').format('jpg').quality(70).url();
}

export type ImageLoader = (photo: SanityPhoto) => Promise<Uint8Array | null>;

const fetchImage: ImageLoader = async (photo) => {
  try {
    const res = await fetch(thumbUrl(photo), { signal: AbortSignal.timeout(8000) });
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
};

/** Runs `fn` over items, a few at a time. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

export async function renderLineSheetPdf(
  sheet: LineSheet,
  options: { siteHost: string; loadImage?: ImageLoader; date?: Date } = { siteHost: 'latitudemaps.com' },
): Promise<Uint8Array> {
  const loadImage = options.loadImage ?? fetchImage;
  const date = options.date ?? new Date();
  const doc = await PDFDocument.create();
  doc.setTitle('Latitude Maps wholesale line sheet');
  doc.setAuthor('Latitude Maps');
  doc.setCreationDate(date);

  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);

  // The built-in PDF fonts only know Western characters; swap anything else.
  const known = new Set(sans.getCharacterSet());
  const safe = (s: string) =>
    [...s.normalize('NFC')].map((c) => (known.has(c.codePointAt(0)!) ? c : c === '\u2212' ? '-' : '?')).join('');
  const fit = (s: string, font: PDFFont, size: number, max: number) => {
    let t = safe(s);
    if (font.widthOfTextAtSize(t, size) <= max) return t;
    while (t.length > 1 && font.widthOfTextAtSize(`${t}…`, size) > max) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  };
  const textRight = (page: PDFPage, s: string, right: number, y: number, font: PDFFont, size: number, color = ink) =>
    page.drawText(safe(s), { x: right - font.widthOfTextAtSize(safe(s), size), y, font, size, color });

  // Photos: fetch all first (a few at a time), then embed.
  const rows = sheet.groups.flatMap((g) => g.rows);
  const uniquePhotos = new Map<string, SanityPhoto>();
  for (const r of rows) {
    if (hasImage(r.photo)) uniquePhotos.set(r.photo.asset?._id ?? r.photo.asset?._ref ?? r.key, r.photo);
  }
  const photoKeys = [...uniquePhotos.keys()];
  const bytes = await mapLimit(photoKeys, 6, (k) => loadImage(uniquePhotos.get(k)!));
  const images = new Map<string, PDFImage>();
  for (let i = 0; i < photoKeys.length; i++) {
    const b = bytes[i];
    if (!b) continue;
    try {
      images.set(photoKeys[i], b[0] === 0x89 ? await doc.embedPng(b) : await doc.embedJpg(b));
    } catch {
      // A photo that can't be read just shows as a blank square.
    }
  }

  const monthYear = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Los_Angeles' });
  const t = sheet.terms;
  const termsLines = [
    [
      `Wholesale: ${t.discount}% off retail`,
      t.openingMinimum ? `Opening order: ${formatPrice(t.openingMinimum)} minimum` : 'Opening order: no minimum',
      t.reorderMinimum ? `Reorders: ${formatPrice(t.reorderMinimum)} minimum` : 'Reorders: no minimum',
    ].join('   ·   '),
    `Payment: ${t.paymentTerms}`,
    `Lead time: ${t.leadTime}`,
  ];

  let page!: PDFPage;
  let y = 0;

  const columnHeads = () => {
    const size = 8;
    const head = (s: string, x: number, right = false) =>
      right ? textRight(page, s, x, y, sansBold, size, soft) : page.drawText(s, { x, y, font: sansBold, size, color: soft });
    head('PRODUCT', COLS.name);
    head('SKU', COLS.sku);
    head('RETAIL', COLS.retailRight, true);
    head('WHOLESALE', COLS.wholesaleRight, true);
    y -= 8;
    page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE.width - MARGIN, y }, thickness: 0.5, color: soft });
    y -= 6;
  };

  const newPage = (first: boolean) => {
    page = doc.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - MARGIN;
    if (first) {
      page.drawText('Latitude Maps', { x: MARGIN, y: y - 20, font: serifBold, size: 24, color: ink });
      textRight(page, 'Wholesale line sheet', PAGE.width - MARGIN, y - 12, sansBold, 11);
      textRight(page, `${monthYear}  ·  ${options.siteHost}`, PAGE.width - MARGIN, y - 26, sans, 9, soft);
      y -= 46;
      page.drawRectangle({ x: MARGIN, y: y - 12 - termsLines.length * 13, width: PAGE.width - 2 * MARGIN, height: 18 + termsLines.length * 13, color: linen });
      let ty = y - 14;
      for (const line of termsLines) {
        page.drawText(fit(line, sans, 9, PAGE.width - 2 * MARGIN - 20), { x: MARGIN + 10, y: ty, font: sans, size: 9, color: ink });
        ty -= 13;
      }
      y = ty - 22;
    } else {
      page.drawText('Latitude Maps', { x: MARGIN, y: y - 10, font: serifBold, size: 12, color: ink });
      textRight(page, `Wholesale line sheet  ·  ${monthYear}`, PAGE.width - MARGIN, y - 10, sans, 9, soft);
      y -= 32;
    }
    columnHeads();
  };

  const bottom = MARGIN + 28;
  newPage(true);

  if (!rows.length) {
    page.drawText('No products are published yet.', { x: MARGIN, y: y - 20, font: sans, size: 11, color: soft });
  }

  for (const group of sheet.groups) {
    if (y - 24 - ROW < bottom) newPage(false);
    y -= 18;
    page.drawText(safe(group.category), { x: MARGIN, y, font: serifBold, size: 14, color: bronzeText });
    y -= 8;
    for (const row of group.rows) {
      if (y - ROW < bottom) newPage(false);
      const top = y;
      const mid = top - ROW / 2;
      // Photo
      const key = hasImage(row.photo) ? (row.photo.asset?._id ?? row.photo.asset?._ref ?? row.key) : '';
      const img = images.get(key);
      if (img) page.drawImage(img, { x: COLS.photo, y: mid - THUMB / 2, width: THUMB, height: THUMB });
      else page.drawRectangle({ x: COLS.photo, y: mid - THUMB / 2, width: THUMB, height: THUMB, color: linen });
      // Name, option, size
      const nameWidth = COLS.sku - COLS.name - 12;
      page.drawText(fit(row.productName, sansBold, 10.5, nameWidth), { x: COLS.name, y: mid + 5, font: sansBold, size: 10.5, color: ink });
      const detail = [row.option, row.option ? null : row.dimensions, row.inStock ? null : 'Currently unavailable']
        .filter(Boolean)
        .join('  ·  ');
      if (detail) page.drawText(fit(detail, sans, 9, nameWidth), { x: COLS.name, y: mid - 9, font: sans, size: 9, color: soft });
      // SKU and prices
      page.drawText(fit(row.sku ?? '—', sans, 9.5, COLS.retailRight - COLS.sku - 50), { x: COLS.sku, y: mid - 3, font: sans, size: 9.5, color: row.sku ? ink : soft });
      textRight(page, formatPrice(row.retail), COLS.retailRight, mid - 3, sans, 10.5, soft);
      textRight(page, formatPrice(row.wholesale), COLS.wholesaleRight, mid - 3, sansBold, 11.5, ink);
      y = top - ROW;
      page.drawLine({ start: { x: COLS.name, y }, end: { x: PAGE.width - MARGIN, y }, thickness: 0.4, color: linen });
    }
    y -= 6;
  }

  // Footer on every page.
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: MARGIN, y: MARGIN + 14 }, end: { x: PAGE.width - MARGIN, y: MARGIN + 14 }, thickness: 0.6, color: bronze });
    const note = 'Prices in USD. Retail prices are suggested. Wholesale orders ship at cost.';
    p.drawText(note, { x: MARGIN, y: MARGIN, font: serif, size: 8.5, color: soft });
    textRight(p, `Page ${i + 1} of ${pages.length}`, PAGE.width - MARGIN, MARGIN, sans, 8.5, soft);
  });

  return doc.save();
}
