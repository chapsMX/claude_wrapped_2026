/** Public domain. Change it here only. */
export const SITE_HOST = 'antwrapped.com';
export const SITE_URL = `https://www.${SITE_HOST}`;

export const YEAR = 2026;
export const EDITION_SIZE = 750;
/** 0 while testing; real numbers (from 1) are assigned at checkout in production. */
export const EDITION_PLACEHOLDER = 0;

/** Piece number with as many digits as the run: 1 → "001" (up to 750). */
export const padEdition = (n: number) => String(n).padStart(String(EDITION_SIZE).length, '0');

export const HANDLE_MAX = 20;

export function cleanHandle(raw: string): string {
  return raw.replace(/^@+/, '').replace(/[^\p{L}\p{N}_.-]/gu, '').slice(0, HANDLE_MAX);
}
