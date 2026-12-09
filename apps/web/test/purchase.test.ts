import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { isPurchaseRef } from '../lib/purchaseRef.ts';

// Minimal localStorage for lib/purchase (browser only).
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
const { clearPurchases, markPaid, newPurchaseRef, paidPurchase, pendingPurchases, rememberCheckout } = await import('../lib/purchase.ts');

beforeEach(() => mem.clear());

test('references are 32 hex characters and validated as such', () => {
  const ref = newPurchaseRef();
  assert.ok(isPurchaseRef(ref));
  assert.notEqual(ref, newPurchaseRef());
  for (const bad of ['', 'abc', `${ref}0`, ref.toUpperCase(), '../../etc/passwd', null, 42]) assert.equal(isPurchaseRef(bad), false);
});

test('a checkout stays pending until marked paid, per Wrapped', () => {
  const ref = newPurchaseRef();
  rememberCheckout('claude-code', ref, 'chaps');
  assert.equal(paidPurchase('claude-code'), null);
  assert.deepEqual(pendingPurchases('claude-code').map((e) => e.ref), [ref]);
  assert.deepEqual(pendingPurchases('claude-ai'), []);

  markPaid('claude-code', ref, [{ source: 'claude-code', edition: 7 }]);
  assert.deepEqual(pendingPurchases('claude-code'), []);
  const paid = paidPurchase('claude-code');
  assert.equal(paid?.handle, 'chaps');
  assert.deepEqual(paid?.pieces, [{ source: 'claude-code', edition: 7 }]);
});

test('keeps the last 5 checkouts and clears with the Wrapped', () => {
  for (let i = 0; i < 7; i++) rememberCheckout('claude-ai', newPurchaseRef(), `h${i}`);
  assert.equal(pendingPurchases('claude-ai').length, 5);
  assert.equal(pendingPurchases('claude-ai')[0]?.handle, 'h6');
  clearPurchases('claude-ai');
  assert.deepEqual(pendingPurchases('claude-ai'), []);
});

test('ignores corrupt storage', () => {
  mem.set('cwrapped:2026:claude-ai:purchases', '{not json');
  assert.deepEqual(pendingPurchases('claude-ai'), []);
  mem.set('cwrapped:2026:claude-ai:purchases', JSON.stringify([{ ref: 'bad', at: 1 }]));
  assert.deepEqual(pendingPurchases('claude-ai'), []);
});
