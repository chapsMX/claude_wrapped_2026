/**
 * Keeps each source's Aggregate (counters only, no chat text) in this browser's
 * localStorage, so a ZIP dropped earlier and a later `npx cwrapped` link add up
 * instead of replacing each other. Re-adding a source replaces it (no double count).
 * Nothing here is sent anywhere.
 */
import { mergeAggregates, type Aggregate } from '@cwrapped/core';
import { YEAR } from './site';

const KEY = `cwrapped:${YEAR}:parts`;

export function loadParts(): Aggregate[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parts = raw ? (JSON.parse(raw) as Aggregate[]) : [];
    // Drop parts saved by an older build that lack newer counters.
    const current = (p: Aggregate) =>
      p && p.schema === 1 && p.year === YEAR && typeof p.codeLines === 'number' && typeof p.tokens?.estimatedContext === 'number';
    return Array.isArray(parts) ? parts.filter(current) : [];
  } catch {
    return [];
  }
}

function saveParts(parts: Aggregate[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(parts));
  } catch {
    // Private mode / full storage: results still work for this visit.
  }
}

/** Replaces any stored part that shares a source with `next`. */
export function addPart(parts: Aggregate[], next: Aggregate): Aggregate[] {
  const kept = parts.filter((p) => !p.sources.some((s) => next.sources.includes(s)));
  const out = [...kept, next];
  saveParts(out);
  return out;
}

export function clearParts(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function combine(parts: Aggregate[]): Aggregate | null {
  return parts.length ? parts.reduce((a, b) => mergeAggregates(a, b)) : null;
}
