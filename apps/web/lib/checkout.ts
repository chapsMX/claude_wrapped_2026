import { encodeAggregate, type Aggregate, type Source } from '@cwrapped/core';

/** Sends the counters (never chat text) and the handle to our server, which returns Shopify's checkout URL. */
export async function startCheckout(source: Source, handle: string, aggregate: Aggregate): Promise<string> {
  const payload = await encodeAggregate(aggregate);
  let res: Response;
  try {
    res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, handle, payload }),
    });
  } catch {
    throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.');
  }
  const body = (await res.json().catch(() => ({}))) as { checkoutUrl?: string; error?: string };
  if (!res.ok || !body.checkoutUrl) throw new Error(body.error || 'No pudimos abrir la tienda. Intenta de nuevo.');
  return body.checkoutUrl;
}
