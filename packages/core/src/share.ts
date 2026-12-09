/**
 * Aggregate <-> URL payload, the contract between the CLI and the web.
 *
 *   https://<host>/#d=<payload>
 *   payload = base64url( deflate-raw( UTF-8( JSON.stringify(aggregate) ) ) )
 *
 * It travels in the fragment on purpose: browsers never send it to the server.
 * Uses CompressionStream / DecompressionStream (modern browsers, Node >= 18).
 */
import type { Aggregate } from './types.ts';
import { daysInYear } from './time.ts';

export const SHARE_YEAR = 2026;

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('bad base64url');
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeAggregate(agg: Aggregate): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(agg));
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCounts = (v: unknown): boolean =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(isNum);

/** Structural check: the payload comes from a URL, so treat it as untrusted. */
function assertAggregate(v: unknown): asserts v is Aggregate {
  const bad = (what: string): never => {
    throw new Error(`Los datos del enlace están incompletos (${what}). Vuelve a correr npx claude-code-wrapped-2026.`);
  };
  if (!v || typeof v !== 'object') bad('formato');
  const a = v as Record<string, unknown>;
  if (a.schema !== 1) throw new Error('Este enlace es de otra versión de Claude Wrapped. Vuelve a correr npx claude-code-wrapped-2026.');
  if (a.year !== SHARE_YEAR) throw new Error(`Este enlace es de ${String(a.year)}; Claude Wrapped solo cuenta ${SHARE_YEAR}.`);
  if (typeof a.timeZone !== 'string') bad('zona horaria');
  if (!Array.isArray(a.sources) || !a.sources.every((s) => s === 'claude-ai' || s === 'claude-code')) bad('fuentes');
  for (const k of ['chats', 'messagesHuman', 'messagesAssistant', 'wordsHuman', 'wordsAssistant', 'workSeconds', 'maxResponseSeconds', 'nightMessages', 'files', 'images', 'codeLines'] as const) {
    if (!isNum(a[k])) bad(k);
  }
  const t = a.tokens as Record<string, unknown> | undefined;
  if (!t || !['input', 'output', 'cacheRead', 'cacheWrite', 'estimated', 'estimatedContext', 'estimatedOutput'].every((k) => isNum(t[k]))) bad('tokens');
  if (!isCounts(a.responseHistogram)) bad('responseHistogram');
  if (!isCounts(a.toolCalls)) bad('toolCalls');
  if (!Array.isArray(a.daily) || a.daily.length !== daysInYear(SHARE_YEAR) || !a.daily.every(isNum)) bad('daily');
  const hw = a.hourWeekday;
  if (!Array.isArray(hw) || hw.length !== 7 || !hw.every((r) => Array.isArray(r) && r.length === 24 && r.every(isNum))) bad('hourWeekday');
  const lc = a.longestChat as Record<string, unknown> | undefined;
  if (!lc || !isNum(lc.messages) || !(lc.date === null || typeof lc.date === 'string')) bad('longestChat');
  if (!(a.firstActivity === null || typeof a.firstActivity === 'string')) bad('firstActivity');
}

export async function decodeAggregate(payload: string): Promise<Aggregate> {
  let parsed: unknown;
  try {
    const bytes = await pipe(fromBase64Url(payload.trim()), new DecompressionStream('deflate-raw'));
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('El enlace está dañado o incompleto. Copia la URL completa que abrió npx claude-code-wrapped-2026.');
  }
  assertAggregate(parsed);
  return parsed;
}

/** Reads `d` from a location hash like `#d=...`; null when absent. */
export function payloadFromHash(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const d = params.get('d');
  return d ? d : null;
}
