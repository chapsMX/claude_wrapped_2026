/**
 * Shopify Storefront API, server only (route handlers and server components).
 * Uses the private Storefront token; nothing here is shipped to the browser.
 */
import type { Source } from '@cwrapped/core';
import { PURCHASE_REF_ATTR } from './purchaseRef';

const API_VERSION = '2026-10';

/** One product per Wrapped, each with its own run of 750. */
export const PRODUCT_HANDLE: Record<Source, string> = {
  'claude-ai': 'claude-wrapped-2026-edicion-claude-ai',
  'claude-code': 'claude-wrapped-2026-edicion-claude-code',
};

/** What the sales panel needs. `available` is null if Shopify doesn't report stock. */
export type Edition = {
  price: number;
  currency: string;
  available: number | null;
  forSale: boolean;
};

type Variant = {
  id: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  price: { amount: string; currencyCode: string };
};

function config() {
  const domain = (process.env.SHOPIFY_STORE_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const token = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN || '';
  return domain && token ? { domain, token } : null;
}

export const shopifyConfigured = () => config() !== null;

async function storefront<T>(query: string, variables: Record<string, unknown>, init: { revalidate?: number } = {}): Promise<T> {
  const cfg = config();
  if (!cfg) throw new Error('Shopify no está configurado (SHOPIFY_STORE_DOMAIN / SHOPIFY_STOREFRONT_PRIVATE_TOKEN).');
  const res = await fetch(`https://${cfg.domain}/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Shopify-Storefront-Private-Token': cfg.token },
    body: JSON.stringify({ query, variables }),
    ...(init.revalidate !== undefined ? { next: { revalidate: init.revalidate } } : { cache: 'no-store' }),
  });
  if (!res.ok) throw new Error(`Shopify respondió ${res.status}`);
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(`Shopify: ${body.errors.map((e) => e.message).join('; ')}`);
  if (!body.data) throw new Error('Shopify no devolvió datos');
  return body.data;
}

const VARIANT_QUERY = `query Variant($handle: String!) {
  product(handle: $handle) {
    variants(first: 1) {
      nodes { id availableForSale quantityAvailable price { amount currencyCode } }
    }
  }
}`;

async function variantFor(source: Source, revalidate?: number): Promise<Variant | null> {
  const data = await storefront<{ product: { variants: { nodes: Variant[] } } | null }>(
    VARIANT_QUERY,
    { handle: PRODUCT_HANDLE[source] },
    { revalidate },
  );
  return data.product?.variants.nodes[0] ?? null;
}

/** Price and stock for the sales panel, cached for a minute. Null if the store isn't reachable. */
export async function getEdition(source: Source): Promise<Edition | null> {
  if (!shopifyConfigured()) return null;
  try {
    const v = await variantFor(source, 60);
    if (!v) return null;
    return {
      price: Number(v.price.amount),
      currency: v.price.currencyCode,
      available: v.quantityAvailable,
      forSale: v.availableForSale && (v.quantityAvailable === null || v.quantityAvailable > 0),
    };
  } catch (err) {
    console.error(JSON.stringify({ evt: 'shopify_edition_error', source, message: err instanceof Error ? err.message : 'unknown' }));
    return null;
  }
}

const CART_CREATE = `mutation CartCreate($input: CartInput!) {
  cartCreate(input: $input) {
    cart { id checkoutUrl }
    userErrors { field message }
  }
}`;

export class SoldOutError extends Error {}

/**
 * Creates a one-item cart and returns Shopify's checkout URL.
 * The line carries the handle to print (visible) and the aggregate counters
 * (hidden, `_` prefix) that the paid-order webhook turns into the packaging PDF.
 */
export async function createCheckout(source: Source, handle: string, payload: string, gaClientId: string | null = null, purchaseRef: string | null = null): Promise<string> {
  const variant = await variantFor(source);
  if (!variant) throw new Error(`No existe el producto ${PRODUCT_HANDLE[source]} en el canal headless.`);
  if (!variant.availableForSale || (variant.quantityAvailable !== null && variant.quantityAvailable <= 0)) {
    throw new SoldOutError('Agotado');
  }
  const data = await storefront<{
    cartCreate: { cart: { id: string; checkoutUrl: string } | null; userErrors: { field: string[] | null; message: string }[] };
  }>(CART_CREATE, {
    input: {
      lines: [
        {
          merchandiseId: variant.id,
          quantity: 1,
          attributes: [
            { key: 'Nombre en el empaque', value: `@${handle}` },
            { key: '_wrapped', value: payload },
          ],
        },
      ],
      attributes: [
        { key: '_source', value: source },
        ...(gaClientId ? [{ key: '_ga_cid', value: gaClientId }] : []),
        ...(purchaseRef ? [{ key: PURCHASE_REF_ATTR, value: purchaseRef }] : []),
      ],
      buyerIdentity: { countryCode: 'MX' },
    },
  });
  const { cart, userErrors } = data.cartCreate;
  if (userErrors.length || !cart) throw new Error(`cartCreate: ${userErrors.map((e) => e.message).join('; ') || 'sin carrito'}`);
  return onCheckoutDomain(cart.checkoutUrl);
}

/**
 * Shopify returns checkout URLs on the store's primary domain (the Kit Sensorial
 * store). SHOPIFY_CHECKOUT_DOMAIN, an alias domain of the same store, keeps the
 * buyer on our own subdomain instead.
 */
function onCheckoutDomain(url: string): string {
  const host = (process.env.SHOPIFY_CHECKOUT_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!host) return url;
  const u = new URL(url);
  u.host = host;
  return u.toString();
}
