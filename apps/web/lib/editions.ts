/**
 * Edition numbers, one run of 750 per Wrapped, in Upstash Redis (Vercel Marketplace).
 * The only user-linked data we keep: order line ↔ piece number. Server only.
 */
import { Redis } from '@upstash/redis';
import type { Source } from '@cwrapped/core';
import type { PurchasePiece } from './purchaseRef';

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

export const editionsConfigured = () => !!(url && token);

let client: Redis | null = null;
function redis(): Redis {
  if (!editionsConfigured()) throw new Error('Redis no está configurado (UPSTASH_REDIS_REST_URL / KV_REST_API_URL).');
  client ??= new Redis({ url, token });
  return client;
}

/**
 * Returns this unit's number, assigning the next one only the first time. Atomic:
 * two orders at once never get the same number, and Shopify retrying the same
 * webhook gets the number it already has.
 */
const ASSIGN = `
local n = redis.call('HGET', KEYS[2], ARGV[1])
if n then return {tonumber(n), 0} end
n = redis.call('INCR', KEYS[1])
redis.call('HSET', KEYS[2], ARGV[1], n)
return {n, 1}`;

export async function assignEdition(source: Source, unitKey: string): Promise<{ edition: number; isNew: boolean }> {
  const [edition, isNew] = (await redis().eval(ASSIGN, [`edition:${source}:counter`, `edition:${source}:units`], [unitKey])) as [number, number];
  return { edition, isNew: isNew === 1 };
}

export class StepBusyError extends Error {}

/**
 * Runs a step of an order once. A finished step is never repeated (Shopify retries
 * webhooks); one in progress elsewhere throws StepBusyError so the webhook answers
 * 503 and Shopify tries again later. A crashed step unlocks after 10 minutes.
 */
export async function runOnce<T>(step: string, key: string, fn: () => Promise<T>): Promise<T | 'already_done'> {
  const r = redis();
  const done = `order-step:${step}:${key}:done`;
  const lock = `order-step:${step}:${key}:lock`;
  if (await r.exists(done)) return 'already_done';
  if ((await r.set(lock, '1', { nx: true, ex: 600 })) !== 'OK') throw new StepBusyError(`${step} en curso`);
  try {
    const out = await fn();
    await r.set(done, '1');
    return out;
  } finally {
    await r.del(lock);
  }
}

/** Per-unit results (number, file, where it was saved), to annotate the order once everything is done. */
export type UnitRecord = { source: Source; edition: number; fileName: string; blobPath?: string; driveUrl?: string };

export async function saveUnit(unitKey: string, data: Partial<UnitRecord>): Promise<void> {
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as Record<string, string | number>;
  if (Object.keys(clean).length) await redis().hset(`order-unit:${unitKey}`, clean);
}

export async function loadUnit(unitKey: string): Promise<Partial<UnitRecord>> {
  return ((await redis().hgetall(`order-unit:${unitKey}`)) ?? {}) as Partial<UnitRecord>;
}

/** Purchase references are kept 180 days: long enough to thank whoever comes back. */
const PURCHASE_TTL = 60 * 60 * 24 * 180;

/** Purchase reference → the pieces of that paid order (safe to repeat on webhook retries). */
export async function savePurchase(ref: string, pieces: PurchasePiece[]): Promise<void> {
  await redis().set(`purchase-ref:${ref}`, JSON.stringify(pieces), { ex: PURCHASE_TTL });
}

/** The pieces of a paid order, or null while it isn't paid (or the reference is unknown). */
export async function loadPurchase(ref: string): Promise<PurchasePiece[] | null> {
  const v = await redis().get<PurchasePiece[] | string>(`purchase-ref:${ref}`);
  if (!v) return null;
  return typeof v === 'string' ? (JSON.parse(v) as PurchasePiece[]) : v;
}
