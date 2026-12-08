/**
 * Width of a line set in Space Grotesk 700, from advance widths measured in Chrome
 * (em per character). The packaging and the PDF render without layout measuring,
 * so the handle and the title are sized from this table to stay on one line.
 */
const SPACE_GROTESK_700: Record<string, number> = {
  '0': 0.65, '1': 0.45, '2': 0.59, '3': 0.61, '4': 0.64, '5': 0.6, '6': 0.62, '7': 0.55, '8': 0.6, '9': 0.62,
  a: 0.58, b: 0.64, c: 0.59, d: 0.64, e: 0.58, f: 0.44, g: 0.64, h: 0.62, i: 0.27, j: 0.27, k: 0.56, l: 0.27, m: 0.85,
  n: 0.62, o: 0.61, p: 0.64, q: 0.64, r: 0.4, s: 0.52, t: 0.46, u: 0.62, v: 0.55, w: 0.78, x: 0.59, y: 0.62, z: 0.52,
  A: 0.63, B: 0.66, C: 0.64, D: 0.67, E: 0.55, F: 0.53, G: 0.66, H: 0.66, I: 0.26, J: 0.61, K: 0.63, L: 0.54, M: 0.88,
  N: 0.67, O: 0.68, P: 0.6, Q: 0.68, R: 0.63, S: 0.61, T: 0.59, U: 0.67, V: 0.62, W: 0.9, X: 0.64, Y: 0.62, Z: 0.58,
  _: 0.62, '.': 0.3, '-': 0.43, '@': 1.01, ' ': 0.25,
};
/** Letters outside the table (other scripts): as wide as a wide lowercase letter. */
const FALLBACK = 0.7;

/** Text width in em, with `letterSpacing` in em per character. Accented letters count as their base letter. */
export function displayWidthEm(text: string, letterSpacing = 0): number {
  let em = 0;
  for (const ch of text) {
    const base = ch.normalize('NFD').replace(/\p{M}/gu, '');
    em += (SPACE_GROTESK_700[base] ?? FALLBACK) + letterSpacing;
  }
  return em;
}

/** Largest font size (≤ max) at which `text` fits `width` px, never below `min`. */
export function fitDisplay(text: string, width: number, max: number, min: number, letterSpacing = 0): number {
  const em = displayWidthEm(text, letterSpacing);
  return em > 0 ? Math.max(min, Math.min(max, Math.floor((width / em) * 10) / 10)) : max;
}
