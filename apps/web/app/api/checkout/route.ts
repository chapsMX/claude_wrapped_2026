import { decodeAggregate, deriveStats, type Source } from '@cwrapped/core';
import { createCheckout, SoldOutError } from '@/lib/shopify';
import { isPurchaseRef } from '@/lib/purchaseRef';
import { cleanHandle } from '@/lib/site';

/** Encoded aggregates are a few KB; anything far bigger isn't ours. */
const MAX_PAYLOAD = 16_000;

const isSource = (v: unknown): v is Source => v === 'claude-ai' || v === 'claude-code';

/** Logs for Vercel: the flow only, never the handle or the stats. */
function log(evt: string, data: Record<string, string | number>) {
  console.log(JSON.stringify({ evt, ...data }));
}

function fail(status: number, error: string, reason: string, source: string, started: number) {
  log('checkout_failed', { reason, source, status, ms: Date.now() - started });
  return Response.json({ error }, { status });
}

/**
 * Starts a purchase: validates the aggregate (counters only, never chat text),
 * creates a Shopify cart with it and returns the checkout URL.
 */
export async function POST(req: Request) {
  const started = Date.now();
  let body: { source?: unknown; handle?: unknown; payload?: unknown; gaClientId?: unknown; purchaseRef?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Solicitud inválida.', 'bad_json', 'unknown', started);
  }

  const { source, payload } = body;
  if (!isSource(source)) return fail(400, 'Solicitud inválida.', 'bad_source', 'unknown', started);
  const handle = typeof body.handle === 'string' ? cleanHandle(body.handle) : '';
  if (!handle) return fail(400, 'Escribe tu nombre para el empaque.', 'no_handle', source, started);
  if (typeof payload !== 'string' || !payload || payload.length > MAX_PAYLOAD) {
    return fail(400, 'Tus números no llegaron completos. Recarga la página e intenta de nuevo.', 'bad_payload', source, started);
  }

  try {
    const agg = await decodeAggregate(payload);
    if (agg.sources.length !== 1 || agg.sources[0] !== source) throw new Error('source mismatch');
    const stats = deriveStats(agg);
    if (stats.source !== source) throw new Error('source mismatch');
  } catch {
    return fail(400, 'Tus números no son válidos. Vuelve a generar tu Wrapped.', 'invalid_payload', source, started);
  }

  try {
    // GA's anonymous client id (e.g. 123456789.1700000000), only if it has that shape.
    const gaClientId = typeof body.gaClientId === 'string' && /^\d{1,12}\.\d{1,12}$/.test(body.gaClientId) ? body.gaClientId : null;
    // Random id from the buyer's browser, for the thank-you once the order is paid.
    const purchaseRef = isPurchaseRef(body.purchaseRef) ? body.purchaseRef : null;
    const checkoutUrl = await createCheckout(source, handle, payload, gaClientId, purchaseRef);
    log('checkout_created', { source, ms: Date.now() - started });
    return Response.json({ checkoutUrl });
  } catch (err) {
    if (err instanceof SoldOutError) {
      return fail(409, 'Esta edición ya se agotó.', 'sold_out', source, started);
    }
    console.error(JSON.stringify({ evt: 'checkout_error', source, message: err instanceof Error ? err.message : 'unknown' }));
    return fail(502, 'No pudimos abrir la tienda. Intenta de nuevo en un momento.', 'shopify_error', source, started);
  }
}
