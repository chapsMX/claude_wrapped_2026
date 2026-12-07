import type { Aggregate, Source } from './types.ts';
import { daysInYear } from './time.ts';

export function emptyAggregate(year: number, timeZone: string, source: Source): Aggregate {
  return {
    schema: 1,
    year,
    timeZone,
    sources: [source],
    chats: 0,
    messagesHuman: 0,
    messagesAssistant: 0,
    wordsHuman: 0,
    wordsAssistant: 0,
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, estimated: 0, estimatedContext: 0, estimatedOutput: 0 },
    workSeconds: 0,
    responseHistogram: {},
    maxResponseSeconds: 0,
    daily: new Array(daysInYear(year)).fill(0),
    hourWeekday: Array.from({ length: 7 }, () => new Array(24).fill(0)),
    nightMessages: 0,
    toolCalls: {},
    files: 0,
    images: 0,
    codeLines: 0,
    longestChat: { messages: 0, date: null },
    firstActivity: null,
  };
}

/** Longest single answer we count; longer gaps are treated as the user stepping away. */
export const MAX_RESPONSE_SECONDS = 3600;

export function recordResponse(agg: Aggregate, seconds: number): void {
  if (!(seconds > 0)) return;
  const s = Math.min(seconds, MAX_RESPONSE_SECONDS);
  agg.workSeconds += s;
  agg.maxResponseSeconds = Math.max(agg.maxResponseSeconds, s);
  const key = s <= 600 ? String(Math.round(s)) : `m${Math.round(s / 60)}`;
  agg.responseHistogram[key] = (agg.responseHistogram[key] ?? 0) + 1;
}

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}_]+/gu);
  return m ? m.length : 0;
}

/** Rough token estimate for text with no reported usage (~4 characters per token). */
export function estimateTokens(chars: number): number {
  return Math.round(chars / 4);
}

function addRecord(target: Record<string, number>, source: Record<string, number>): void {
  for (const [k, v] of Object.entries(source)) target[k] = (target[k] ?? 0) + v;
}

/** Combine two aggregates of the same year (e.g. claude.ai + Claude Code). */
export function mergeAggregates(a: Aggregate, b: Aggregate): Aggregate {
  if (a.year !== b.year) throw new Error(`No se pueden juntar años distintos (${a.year} y ${b.year})`);
  const out = structuredClone(a);
  out.sources = [...new Set([...a.sources, ...b.sources])];
  out.chats += b.chats;
  out.messagesHuman += b.messagesHuman;
  out.messagesAssistant += b.messagesAssistant;
  out.wordsHuman += b.wordsHuman;
  out.wordsAssistant += b.wordsAssistant;
  for (const k of Object.keys(out.tokens) as (keyof Aggregate['tokens'])[]) out.tokens[k] += b.tokens[k];
  out.workSeconds += b.workSeconds;
  addRecord(out.responseHistogram, b.responseHistogram);
  out.maxResponseSeconds = Math.max(a.maxResponseSeconds, b.maxResponseSeconds);
  out.daily = out.daily.map((v, i) => v + (b.daily[i] ?? 0));
  out.hourWeekday = out.hourWeekday.map((row, d) => row.map((v, h) => v + (b.hourWeekday[d]?.[h] ?? 0)));
  out.nightMessages += b.nightMessages;
  addRecord(out.toolCalls, b.toolCalls);
  out.files += b.files;
  out.images += b.images;
  out.codeLines += b.codeLines;
  if (b.longestChat.messages > out.longestChat.messages) out.longestChat = { ...b.longestChat };
  if (b.firstActivity && (!out.firstActivity || b.firstActivity < out.firstActivity)) out.firstActivity = b.firstActivity;
  return out;
}
