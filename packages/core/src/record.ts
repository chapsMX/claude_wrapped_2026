import type { Aggregate } from './types.ts';
import { localParts, type LocalParts } from './time.ts';

/**
 * Count one human message at `date`. Returns its local parts when it falls in
 * the aggregate's year, or null when it should be ignored.
 */
export function recordHumanMessage(agg: Aggregate, date: Date): LocalParts | null {
  const p = localParts(date, agg.timeZone);
  if (p.year !== agg.year) return null;
  agg.messagesHuman += 1;
  agg.daily[p.dayOfYear] = (agg.daily[p.dayOfYear] ?? 0) + 1;
  const row = agg.hourWeekday[p.weekday];
  if (row) row[p.hour] = (row[p.hour] ?? 0) + 1;
  if (p.hour < 6) agg.nightMessages += 1;
  if (!agg.firstActivity || p.isoDate < agg.firstActivity) agg.firstActivity = p.isoDate;
  return p;
}

export function inYear(agg: Aggregate, date: Date): boolean {
  return localParts(date, agg.timeZone).year === agg.year;
}

export function addToolCall(agg: Aggregate, name: unknown): void {
  const key = typeof name === 'string' && name ? name : 'unknown';
  agg.toolCalls[key] = (agg.toolCalls[key] ?? 0) + 1;
}

export function considerLongestChat(agg: Aggregate, messages: number, date: Date | null): void {
  if (messages > agg.longestChat.messages) {
    agg.longestChat = { messages, date: date ? localParts(date, agg.timeZone).isoDate : null };
  }
}
