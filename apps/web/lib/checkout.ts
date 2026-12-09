import { encodeAggregate, type Aggregate, type Source } from '@cwrapped/core';
import { getGaClientId } from './analytics';

/** Sends the counters (never chat text) and the handle to our server, which returns Shopify's checkout URL. */
export async function startCheckout(source: Source, handle: string, aggregate: Aggregate, purchaseRef: string): Promise<string> {
  const [payload, gaClientId] = await Promise.all([encodeAggregate(aggregate), getGaClientId()]);
  let res: Response;
  try {
    res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, handle, payload, gaClientId, purchaseRef }),
    });
  } catch {
    throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.');
  }
  const body = (await res.json().catch(() => ({}))) as { checkoutUrl?: string; error?: string };
  if (!res.ok || !body.checkoutUrl) throw new Error(body.error || 'No pudimos abrir la tienda. Intenta de nuevo.');
  return body.checkoutUrl;
}
