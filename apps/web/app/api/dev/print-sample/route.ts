import { decodeAggregate, deriveStats } from '@cwrapped/core';
import { pdfFileName, PRODUCT_LABEL, renderOrderPdf } from '@/lib/pdf';

/** Development only: GET /api/dev/print-sample?d=<payload>&n=42 renders an order PDF without Shopify. */
export async function GET(req: Request) {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const url = new URL(req.url);
  const payload = url.searchParams.get('d');
  if (!payload) return new Response('Falta ?d=<payload>', { status: 400 });
  const stats = deriveStats(await decodeAggregate(payload));
  const edition = Number(url.searchParams.get('n') || 42);
  const fileName = pdfFileName(stats.source, edition, '1234');
  const pdf = await renderOrderPdf({
    stats,
    handle: url.searchParams.get('h') || 'prueba',
    edition,
    orderNumber: '1234',
    buyer: 'Nombre de Prueba',
    productLabel: PRODUCT_LABEL[stats.source],
    fileName,
  });
  return new Response(pdf as BodyInit, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${fileName}"` } });
}
