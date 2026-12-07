/**
 * API-equivalent spend and energy, both estimates.
 *
 * claude.ai is a subscription, so "spend" is what the same tokens would cost on
 * the API at a Sonnet-class reference price. claude.ai exports carry no token
 * counts: input is estimated as the visible conversation re-sent on every turn,
 * output as Claude's visible text and thinking. Claude Code reports real usage.
 */
import type { Aggregate } from './types.ts';

/** USD per million tokens (Sonnet-class reference price). */
export const PRICE_PER_MTOK = { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 } as const;

/**
 * Wh per thousand tokens. Rough public estimates for large models: generating
 * output costs the most, reading fresh input less, cached input far less.
 */
export const WH_PER_KTOK = { output: 0.6, input: 0.3, cacheRead: 0.03 } as const;

export function tokenMix(agg: Aggregate) {
  const t = agg.tokens;
  return {
    input: t.input + t.estimatedContext,
    output: t.output + t.estimatedOutput,
    cacheWrite: t.cacheWrite,
    cacheRead: t.cacheRead,
  };
}

export function apiCostUsd(agg: Aggregate): number {
  const m = tokenMix(agg);
  const p = PRICE_PER_MTOK;
  const usd = (m.input * p.input + m.output * p.output + m.cacheWrite * p.cacheWrite + m.cacheRead * p.cacheRead) / 1e6;
  return Math.round(usd * 100) / 100;
}

export function energyKwh(agg: Aggregate): number {
  const m = tokenMix(agg);
  const w = WH_PER_KTOK;
  const wh = (m.output * w.output + (m.input + m.cacheWrite) * w.input + m.cacheRead * w.cacheRead) / 1000;
  return Math.round((wh / 1000) * 100) / 100;
}
