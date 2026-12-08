/**
 * GA4 Measurement Protocol, server only: the `purchase` event, sent from the
 * paid-order webhook (payment happens in Shopify, never on our pages).
 * Same privacy rule as the client: no Wrapped data, only the sale.
 */
import { randomInt } from 'node:crypto';

const measurementId = () => process.env.GA4_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_ID || '';
export const gaServerConfigured = () => !!(measurementId() && process.env.GA4_API_SECRET);

export type PurchaseItem = { item_id: 'cai' | 'cc'; item_name: string; price: number; quantity: number };

/** `clientId` links the sale to the visit that started it (sent with the cart); a random one otherwise. */
export async function sendPurchase(p: {
  clientId: string | null;
  transactionId: string;
  currency: string;
  value: number;
  items: PurchaseItem[];
}): Promise<void> {
  const client_id = p.clientId || `${randomInt(1e9)}.${Math.floor(Date.now() / 1000)}`;
  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId())}&api_secret=${encodeURIComponent(process.env.GA4_API_SECRET || '')}`;
  const res = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({
      client_id,
      events: [{ name: 'purchase', params: { transaction_id: p.transactionId, currency: p.currency, value: p.value, items: p.items } }],
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Measurement Protocol respondió ${res.status}`);
}
