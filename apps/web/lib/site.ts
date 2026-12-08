/** Public domain. Change it here only. */
export const SITE_HOST = 'antwrapped.com';
export const SITE_URL = `https://www.${SITE_HOST}`;

export const YEAR = 2026;
export const EDITION_SIZE = 750;
/** 0 while testing; real numbers (from 1) are assigned at checkout in production. */
export const EDITION_PLACEHOLDER = 0;
/**
 * Pieces sold per run (750 for claude.ai, 750 for Claude Code). Placeholder until
 * step 6: it will come from each Shopify product's inventory.
 */
export const EDITION_SOLD: Record<'claude-ai' | 'claude-code', number> = { 'claude-ai': 0, 'claude-code': 0 };

/** TODO(paso 6): sale del precio de cada producto en Shopify. Solo se usa para el evento begin_checkout. */
export const FIGURE_PRICE_MXN = 0;

export const HANDLE_MAX = 20;

export function cleanHandle(raw: string): string {
  return raw.replace(/^@+/, '').replace(/[^\p{L}\p{N}_.-]/gu, '').slice(0, HANDLE_MAX);
}
