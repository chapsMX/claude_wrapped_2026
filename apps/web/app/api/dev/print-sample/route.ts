import { decodeAggregate, deriveStats } from '@cwrapped/core';
import { pdfFileName, printHtml, PRODUCT_LABEL, renderOrderPdf } from '@/lib/pdf';

/** Development only: GET /api/dev/print-sample?d=<payload>&n=42 renders an order PDF without Shopify (&html=1: the HTML instead). */
export async function GET(req: Request) {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const url = new URL(req.url);
  const payload = url.searchParams.get('d');
  if (!payload) return new Response('Falta ?d=<payload>', { status: 400 });
  const stats = deriveStats(await decodeAggregate(payload));
  const edition = Number(url.searchParams.get('n') || 42);
  const fileName = pdfFileName(stats.source, edition, '1234');
  const info = {
    stats,
    handle: url.searchParams.get('h') || 'prueba',
    edition,
    orderNumber: '1234',
    buyer: 'Nombre de Prueba',
    productLabel: PRODUCT_LABEL[stats.source],
    fileName,
  };
  if (url.searchParams.get('html')) return new Response(await printHtml(info), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  const pdf = await renderOrderPdf(info);
  return new Response(pdf as BodyInit, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${fileName}"` } });
}
