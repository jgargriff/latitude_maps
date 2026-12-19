// Turns rich text from the Studio (bold, lists, links) into HTML,
// and into plain text for search engines and link previews.
import { toHTML, escapeHTML } from '@portabletext/to-html';
import type { PortableTextBlock } from '@portabletext/types';

export function richTextToHtml(blocks?: PortableTextBlock[] | null): string {
  if (!blocks?.length) return '';
  return toHTML(blocks, {
    components: {
      marks: {
        link: ({ children, value }) => {
          const href = typeof value?.href === 'string' ? value.href : '';
          const safe = /^(https?:|mailto:|\/)/i.test(href) ? href : '#';
          const external = /^https?:/i.test(safe) && !safe.includes('latitudemaps.com');
          return `<a href="${escapeHTML(safe)}"${external ? ' rel="noopener" target="_blank"' : ''}>${children}</a>`;
        },
      },
    },
    onMissingComponent: false,
  });
}

export function richTextToPlain(blocks?: PortableTextBlock[] | null): string {
  if (!blocks?.length) return '';
  return blocks
    .map((block) =>
      Array.isArray((block as { children?: unknown }).children)
        ? (block as { children: { text?: string }[] }).children.map((c) => c.text ?? '').join('')
        : '',
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Shorten text to a length that fits in Google results and link previews. */
export function truncate(text: string, max = 155): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}
