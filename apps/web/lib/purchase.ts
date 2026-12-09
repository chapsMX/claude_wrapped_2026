/**
 * Purchases started in this browser, per Wrapped, in localStorage: the random reference
 * sent with the checkout, the handle on the pack and, once paid, the piece numbers.
 * Only the reference is ever sent (to ask whether that order is paid). Browser only.
 */
import type { Source } from '@cwrapped/core';
import { isPurchaseRef, type PurchasePiece } from './purchaseRef';
import { YEAR } from './site';

export type PurchaseEntry = { ref: string; handle: string; at: number; pieces?: PurchasePiece[] };

const key = (source: Source) => `cwrapped:${YEAR}:${source}:purchases`;
/** Abandoned checkouts are kept this long, in case the payment arrives late. */
const PENDING_MS = 30 * 24 * 3600 * 1000;
const MAX_ENTRIES = 5;

function read(source: Source): PurchaseEntry[] {
  try {
    const list = JSON.parse(localStorage.getItem(key(source)) || '[]') as PurchaseEntry[];
    return Array.isArray(list) ? list.filter((e) => isPurchaseRef(e?.ref) && typeof e.at === 'number') : [];
  } catch {
    return [];
  }
}

function write(source: Source, list: PurchaseEntry[]): void {
  try {
    localStorage.setItem(key(source), JSON.stringify(list.slice(-MAX_ENTRIES)));
  } catch {
    // Private mode or full storage: no thank-you, the purchase itself is unaffected.
  }
}

export function newPurchaseRef(): string {
  return crypto.randomUUID().replace(/-/g, '');
}

/** Called right before going to Shopify's checkout. */
export function rememberCheckout(source: Source, ref: string, handle: string): void {
  write(source, [...read(source).filter((e) => e.ref !== ref), { ref, handle, at: Date.now() }]);
}

/** The latest paid purchase of this Wrapped, if any. */
export function paidPurchase(source: Source): PurchaseEntry | null {
  return read(source).filter((e) => e.pieces?.length).at(-1) ?? null;
}

/** Checkouts not yet known as paid, newest first. */
export function pendingPurchases(source: Source): PurchaseEntry[] {
  return read(source)
    .filter((e) => !e.pieces?.length && Date.now() - e.at < PENDING_MS)
    .reverse();
}

export function markPaid(source: Source, ref: string, pieces: PurchasePiece[]): PurchaseEntry | null {
  const list = read(source);
  const entry = list.find((e) => e.ref === ref);
  if (!entry) return null;
  entry.pieces = pieces;
  write(source, list);
  return entry;
}

/** "Borrar mis números": purchases go too. */
export function clearPurchases(source: Source): void {
  try {
    localStorage.removeItem(key(source));
  } catch {
    // ignore
  }
}

/** Asks our server whether that order is paid. Null while it isn't (or on any error). */
export async function fetchPurchase(ref: string): Promise<PurchasePiece[] | null> {
  try {
    const res = await fetch(`/api/purchase?ref=${ref}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { pieces?: PurchasePiece[] | null };
    return body.pieces?.length ? body.pieces : null;
  } catch {
    return null;
  }
}
