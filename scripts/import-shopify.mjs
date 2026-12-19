#!/usr/bin/env node
/*
  ─────────────────────────────────────────────────────────────────────────────
  Import product descriptions, photos and options from a Shopify CSV export
  into Sanity.

  WHAT IT DOES
  - Reads Shopify's "Export products" CSV (Shopify admin → Products → Export).
  - Matches each Shopify product to a Sanity product by its web address
    (Shopify "Handle" = Sanity "Web address"/slug).
  - Fills in what's missing: long description, photos (with alt text),
    sizes & options, compare-at price.
  - Writes everything as DRAFTS, so you review in the Studio and press Publish.
  - Never changes names or prices you've already set, and never touches
    anything that's already filled in — unless you add --overwrite.
  - Products in the CSV that aren't in Sanity yet are created as new drafts
    (you'll need to pick their category in the Studio before publishing).

  BEFORE YOU RUN IT
  1. In Sanity (sanity.io/manage → your project → API → Tokens), create a token
     with "Editor" permissions. Copy it.
  2. Put it in your local .env file (never in this file, never in Vercel):
       SANITY_API_WRITE_TOKEN=paste-it-here
  3. Put the CSV somewhere on your computer, e.g. in this folder.

  HOW TO RUN IT
    First, a practice run that only PRINTS what it would do (changes nothing):
      node --env-file=.env scripts/import-shopify.mjs products_export.csv

    When the practice run looks right, run it for real:
      node --env-file=.env scripts/import-shopify.mjs products_export.csv --write

  OPTIONS
    --write       Actually save changes to Sanity (otherwise it's a practice run).
    --overwrite   Replace descriptions/photos/options even if already filled in.
    --skip-photos Don't download or upload photos.
  ─────────────────────────────────────────────────────────────────────────────
*/
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { createClient } from '@sanity/client';
import { parse } from 'csv-parse/sync';
import { htmlToBlocks } from '@portabletext/block-tools';
import { Schema } from '@sanity/schema';
import { JSDOM } from 'jsdom';

// ── Settings ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const csvPath = args.find((a) => !a.startsWith('--'));
const WRITE = args.includes('--write');
const OVERWRITE = args.includes('--overwrite');
const SKIP_PHOTOS = args.includes('--skip-photos');

const projectId = process.env.PUBLIC_SANITY_PROJECT_ID || 'mkalbu2u';
const dataset = process.env.PUBLIC_SANITY_DATASET || 'production';
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!csvPath) {
  console.error('Please give the CSV file, e.g.\n  node --env-file=.env scripts/import-shopify.mjs products_export.csv');
  process.exit(1);
}
if (!token) {
  console.error('Missing SANITY_API_WRITE_TOKEN in your .env file. See the instructions at the top of this script.');
  process.exit(1);
}

const client = createClient({ projectId, dataset, token, apiVersion: '2026-12-01', useCdn: false });

// Rich text rules, kept in step with sanity/schemaTypes/blockContent.ts,
// so Shopify's HTML becomes the same bold/lists/links the Studio allows.
const BLOCK_SCHEMA = Schema.compile({
  name: 'import',
  types: [
    {
      name: 'importDoc',
      type: 'document',
      fields: [
        {
          name: 'description',
          type: 'array',
          of: [
            {
              type: 'block',
              styles: [
                { title: 'Normal', value: 'normal' },
                { title: 'Heading', value: 'h3' },
                { title: 'Small heading', value: 'h4' },
                { title: 'Quote', value: 'blockquote' },
              ],
              lists: [
                { title: 'Bullets', value: 'bullet' },
                { title: 'Numbers', value: 'number' },
              ],
              marks: {
                decorators: [
                  { title: 'Bold', value: 'strong' },
                  { title: 'Italic', value: 'em' },
                ],
                annotations: [{ name: 'link', type: 'object', fields: [{ name: 'href', type: 'url' }] }],
              },
            },
          ],
        },
      ],
    },
  ],
})
  .get('importDoc')
  .fields.find((f) => f.name === 'description').type;

const htmlToRichText = (html) =>
  htmlToBlocks(
    // Shopify often uses h1/h2 inside descriptions; the Studio allows h3/h4, so shift them down.
    html.replace(/<(\/?)h[12](\s[^>]*)?>/gi, '<$1h3>').replace(/<(\/?)h[56](\s[^>]*)?>/gi, '<$1h4>'),
    BLOCK_SCHEMA,
    { parseHtml: (h) => new JSDOM(h).window.document },
  );

// ── Helpers ─────────────────────────────────────────────────────────────────
const money = (v) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[$,]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
};
const key = () => Math.random().toString(36).slice(2, 12);
const isEmpty = (v) => v === undefined || v === null || (Array.isArray(v) && v.length === 0);
const stripHtml = (html) => new JSDOM(html).window.document.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** Group Shopify's one-row-per-variant/photo CSV into one object per product. */
function groupProducts(rows) {
  const products = new Map();
  for (const row of rows) {
    const handle = row['Handle']?.trim();
    if (!handle) continue;
    if (!products.has(handle)) {
      products.set(handle, { handle, title: '', bodyHtml: '', type: '', tags: '', variants: [], images: [] });
    }
    const p = products.get(handle);
    if (row['Title']) p.title = row['Title'].trim();
    if (row['Body (HTML)']) p.bodyHtml = row['Body (HTML)'];
    if (row['Type']) p.type = row['Type'];
    if (row['Tags']) p.tags = row['Tags'];

    const optionValues = ['Option1 Value', 'Option2 Value', 'Option3 Value']
      .map((col) => row[col]?.trim())
      .filter((v) => v && v !== 'Default Title');
    const price = money(row['Variant Price']);
    if (price !== undefined) {
      p.variants.push({
        name: optionValues.join(' / '),
        price,
        compareAtPrice: money(row['Variant Compare At Price']),
        sku: row['Variant SKU']?.trim() || undefined,
      });
    }

    const src = row['Image Src']?.trim();
    if (src && !p.images.some((img) => img.src === src)) {
      p.images.push({
        src,
        alt: row['Image Alt Text']?.trim() || '',
        position: Number.parseInt(row['Image Position'], 10) || p.images.length + 1,
      });
    }
  }
  for (const p of products.values()) p.images.sort((a, b) => a.position - b.position);
  return [...products.values()];
}

/** Guess the Sanity category from Shopify's Type/Tags, if a name matches. */
function guessCategory(product, categories) {
  const haystack = `${product.type} ${product.tags}`.toLowerCase();
  return categories.find((c) => haystack.includes(c.name.toLowerCase()));
}

/** Upload a photo once; re-running the script reuses the earlier upload. */
async function uploadPhoto(img, productName) {
  const existing = await client.fetch('*[_type == "sanity.imageAsset" && source.id == $id][0]._id', { id: img.src });
  let assetId = existing;
  if (!assetId) {
    const res = await fetch(img.src);
    if (!res.ok) throw new Error(`Couldn't download ${img.src} (HTTP ${res.status})`);
    const buffer = Buffer.from(await res.arrayBuffer());
    const filename = basename(new URL(img.src).pathname);
    const asset = await client.assets.upload('image', buffer, {
      filename,
      source: { name: 'shopify', id: img.src, url: img.src },
    });
    assetId = asset._id;
  }
  return {
    _type: 'image',
    _key: key(),
    asset: { _type: 'reference', _ref: assetId },
    // Shopify alt text is often empty; fall back to something sensible you can improve later.
    alt: img.alt || `3D printed topographic relief map of ${productName}`,
  };
}

// ── Main ────────────────────────────────────────────────────────────────────
const csv = await readFile(csvPath, 'utf8');
const rows = parse(csv, { columns: true, skip_empty_lines: true, bom: true, relax_column_count: true });
const shopifyProducts = groupProducts(rows);

const sanityProducts = await client.fetch(
  '*[_type == "product"]{_id, name, "slug": slug.current, description, photos, variants, compareAtPrice, shortDescription}',
);
const categories = await client.fetch('*[_type == "category" && !(_id in path("drafts.**"))]{_id, name}');

console.log(`\n${WRITE ? 'IMPORTING' : 'PRACTICE RUN (nothing will be saved; add --write to save)'}`);
console.log(`Shopify products in CSV: ${shopifyProducts.length}. Products in Sanity: ${sanityProducts.length}.\n`);

const summary = { updated: 0, created: 0, unchanged: 0, failed: 0 };

for (const sp of shopifyProducts) {
  // Prefer the draft if one exists, otherwise the published version.
  const matches = sanityProducts.filter((d) => d.slug === sp.handle);
  const draft = matches.find((d) => d._id.startsWith('drafts.'));
  const published = matches.find((d) => !d._id.startsWith('drafts.'));
  const current = draft ?? published;
  const baseId = current ? current._id.replace(/^drafts\./, '') : `product-${sp.handle}`.slice(0, 120);
  const name = current?.name || sp.title || sp.handle;

  const changes = {};
  const notes = [];

  // Long description
  if (sp.bodyHtml && (OVERWRITE || isEmpty(current?.description))) {
    changes.description = htmlToRichText(sp.bodyHtml);
    notes.push(`description (${changes.description.length} paragraphs)`);
  }
  // Short description: first sentence of the Shopify text, only if empty
  if (sp.bodyHtml && !current?.shortDescription) {
    const text = stripHtml(sp.bodyHtml);
    const first = text.split(/(?<=[.!?])\s/)[0]?.slice(0, 200);
    if (first) {
      changes.shortDescription = first;
      notes.push('short description');
    }
  }
  // Sizes & options: only if Shopify has more than one, or a named option
  const namedVariants = sp.variants.filter((v) => v.name);
  if (namedVariants.length > 0 && (OVERWRITE || isEmpty(current?.variants))) {
    changes.variants = namedVariants.map((v) => ({
      _type: 'variant',
      _key: key(),
      name: v.name,
      price: v.price,
      ...(v.compareAtPrice && v.compareAtPrice > v.price ? { compareAtPrice: v.compareAtPrice } : {}),
      ...(v.sku ? { sku: v.sku } : {}),
      inStock: true,
    }));
    notes.push(`${changes.variants.length} options`);
  }
  // Compare-at (sale) price from the first variant
  const firstVariant = sp.variants[0];
  if (
    firstVariant?.compareAtPrice &&
    firstVariant.compareAtPrice > firstVariant.price &&
    (OVERWRITE || current?.compareAtPrice === undefined)
  ) {
    changes.compareAtPrice = firstVariant.compareAtPrice;
    notes.push(`compare-at price $${changes.compareAtPrice}`);
  }
  // Photos
  const wantPhotos = !SKIP_PHOTOS && sp.images.length > 0 && (OVERWRITE || isEmpty(current?.photos));
  if (wantPhotos) notes.push(`${sp.images.length} photos`);

  if (notes.length === 0) {
    console.log(`· ${name}: nothing to fill in`);
    summary.unchanged++;
    continue;
  }

  const action = current ? 'update' : 'create new draft';
  console.log(`${current ? '✎' : '+'} ${name} (/products/${sp.handle}): ${action} → ${notes.join(', ')}`);
  if (!WRITE) {
    current ? summary.updated++ : summary.created++;
    continue;
  }

  try {
    if (wantPhotos) {
      changes.photos = [];
      for (const img of sp.images) changes.photos.push(await uploadPhoto(img, name));
    }

    const draftId = `drafts.${baseId}`;
    if (current) {
      // Start the draft from the latest version (draft or published), then add the changes.
      const latest = await client.getDocument(current._id);
      await client.createOrReplace({ ...latest, ...changes, _id: draftId });
      summary.updated++;
    } else {
      const category = guessCategory(sp, categories);
      await client.create({
        _id: draftId,
        _type: 'product',
        name,
        slug: { _type: 'slug', current: sp.handle },
        ...(category ? { category: { _type: 'reference', _ref: category._id } } : {}),
        price: firstVariant?.price,
        inStock: true,
        featured: false,
        sortOrder: 100,
        ...changes,
      });
      if (!category) console.log(`    ↳ Pick a category for "${name}" in the Studio before publishing.`);
      summary.created++;
    }
  } catch (err) {
    summary.failed++;
    console.error(`  ✗ ${name}: ${err instanceof Error ? err.message : err}`);
  }
}

console.log(
  `\nDone. ${WRITE ? '' : '(Practice run) '}Updated: ${summary.updated}, new drafts: ${summary.created}, nothing to do: ${summary.unchanged}, failed: ${summary.failed}.`,
);
if (WRITE && summary.updated + summary.created > 0) {
  console.log('Open /studio, review each product, add or improve alt text, then press Publish.');
}
