/**
 * Purchase reference: a random id the buyer's browser makes when it starts a checkout.
 * It travels as a hidden cart attribute, comes back in the paid order, and lets the
 * site thank that browser with its piece number. It identifies nobody. Browser and server.
 */
import type { Source } from '@cwrapped/core';

export type PurchasePiece = { source: Source; edition: number };

/** 32 lowercase hex characters (a UUID without dashes). */
export const isPurchaseRef = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);

/** Cart attribute that carries the reference (hidden: `_` prefix). */
export const PURCHASE_REF_ATTR = '_wrapped_ref';
