// GET /wholesale/line-sheet.pdf: the line sheet as a PDF download.
// Only works for visitors who have entered the line sheet password.
import type { APIRoute } from 'astro';
import { renderLineSheetPdf } from '../../lib/server/lineSheetPdf';
import { getLineSheet, hasLineSheetAccess, LINE_SHEET_COOKIE } from '../../lib/server/wholesale';

export const prerender = false;

export const GET: APIRoute = async ({ cookies, redirect, site, url }) => {
  if (!hasLineSheetAccess(cookies.get(LINE_SHEET_COOKIE)?.value)) return redirect('/wholesale/line-sheet', 303);

  const sheet = await getLineSheet();
  const pdf = await renderLineSheetPdf(sheet, { siteHost: (site ?? url).host.replace(/^www\./, '') });
  const month = new Date().toISOString().slice(0, 7);
  return new Response(pdf as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Latitude-Maps-line-sheet-${month}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
};
