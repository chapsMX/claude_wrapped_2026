import { StepBusyError } from '@/lib/editions';
import { log, processPaidOrder, type PaidOrder } from '@/lib/orders';
import { verifyWebhook } from '@/lib/shopifyAdmin';

// Chromium + uploads: give the PDF time on a cold start.
export const maxDuration = 120;

/**
 * Shopify `orders/paid` webhook. Verifies the signature, then numbers each Wrapped
 * piece and makes its PDF. Errors answer 5xx so Shopify retries; every step is
 * idempotent, so a retry only finishes what was missing.
 */
export async function POST(req: Request) {
  const started = Date.now();
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get('x-shopify-hmac-sha256'))) {
    log('webhook_bad_signature');
    return new Response('Unauthorized', { status: 401 });
  }
  if (req.headers.get('x-shopify-topic') !== 'orders/paid') return new Response('Ignored', { status: 200 });

  let order: PaidOrder;
  try {
    order = JSON.parse(raw) as PaidOrder;
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }
  try {
    await processPaidOrder(order);
    log('webhook_done', { order: order.id, ms: Date.now() - started });
    return new Response('OK', { status: 200 });
  } catch (err) {
    if (err instanceof StepBusyError) {
      log('webhook_busy', { order: order.id });
      return new Response('Busy', { status: 503 });
    }
    console.error(JSON.stringify({ evt: 'webhook_error', order: order.id, message: err instanceof Error ? err.message : 'unknown' }));
    return new Response('Error', { status: 500 });
  }
}
