/**
 * Keeps each Wrapped's Aggregate (counters only, no chat text) in this browser's
 * localStorage: one entry for claude.ai, one for Claude Code. They are never
 * added together. Nothing here is sent anywhere.
 */
import type { Aggregate, Source } from '@cwrapped/core';
import { YEAR } from './site';

const key = (source: Source) => `cwrapped:${YEAR}:${source}`;
/** Older builds kept both sources in one list. */
const LEGACY_KEY = `cwrapped:${YEAR}:parts`;

function valid(a: Aggregate | null | undefined, source: Source): a is Aggregate {
  return (
    !!a &&
    a.schema === 1 &&
    a.year === YEAR &&
    Array.isArray(a.sources) &&
    a.sources.length === 1 &&
    a.sources[0] === source &&
    typeof a.codeLines === 'number' &&
    typeof a.tokens?.estimatedContext === 'number'
  );
}

function migrateLegacy(): void {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return;
    localStorage.removeItem(LEGACY_KEY);
    const parts = JSON.parse(raw) as Aggregate[];
    if (!Array.isArray(parts)) return;
    for (const p of parts) {
      const s = p?.sources?.[0];
      if (s && valid(p, s) && !localStorage.getItem(key(s))) localStorage.setItem(key(s), JSON.stringify(p));
    }
  } catch {
    // ignore
  }
}

export function loadWrapped(source: Source): Aggregate | null {
  migrateLegacy();
  try {
    const raw = localStorage.getItem(key(source));
    const agg = raw ? (JSON.parse(raw) as Aggregate) : null;
    return valid(agg, source) ? agg : null;
  } catch {
    return null;
  }
}

export function saveWrapped(agg: Aggregate): void {
  const source = agg.sources[0];
  if (!source || !valid(agg, source)) return;
  try {
    localStorage.setItem(key(source), JSON.stringify(agg));
  } catch {
    // Private mode / full storage: results still work for this visit.
  }
}

export function clearWrapped(source: Source): void {
  try {
    localStorage.removeItem(key(source));
  } catch {
    // ignore
  }
}
