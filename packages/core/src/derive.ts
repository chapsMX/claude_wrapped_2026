import type { Aggregate, Source, WrappedStats } from './types.ts';
import { isoFromDayOfYear } from './time.ts';
import { CATEGORY_LABELS, categoryTotals, subagentCount, webSearchCount } from './tools.ts';
import { pickArchetype } from './archetypes.ts';
import { apiCostUsd, energyKwh } from './cost.ts';
import { MAX_RESPONSE_SECONDS } from './aggregate.ts';

function bucketSeconds(key: string): number {
  return key.startsWith('m') ? Number(key.slice(1)) * 60 : Number(key);
}

function medianFromHistogram(hist: Record<string, number>): number | null {
  const entries = Object.entries(hist)
    .map(([k, n]) => [bucketSeconds(k), n] as const)
    .sort((a, b) => a[0] - b[0]);
  const total = entries.reduce((a, [, n]) => a + n, 0);
  if (!total) return null;
  let seen = 0;
  for (const [s, n] of entries) {
    seen += n;
    if (seen >= total / 2) return s;
  }
  return null;
}

function longestStreak(daily: number[]): number {
  let best = 0;
  let cur = 0;
  for (const v of daily) {
    cur = v > 0 ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

function argmax(values: number[]): { index: number; value: number } | null {
  let index = -1;
  let value = 0;
  values.forEach((v, i) => {
    if (v > value) {
      value = v;
      index = i;
    }
  });
  return index < 0 ? null : { index, value };
}

/** The single source of an aggregate. claude.ai and Claude Code are never mixed. */
export function sourceOf(agg: Aggregate): Source {
  const [source, ...rest] = agg.sources;
  if (!source || rest.length) {
    throw new Error('Un Wrapped es de una sola fuente: claude.ai o Claude Code, no las dos.');
  }
  return source;
}

export function deriveStats(agg: Aggregate): WrappedStats {
  const source = sourceOf(agg);
  const t = agg.tokens;
  const realTokens = t.input + t.output + t.cacheWrite;
  const totals = categoryTotals(agg.toolCalls);
  const toolTotal = Object.values(totals).reduce((a, b) => a + b, 0);

  const months = new Array(12).fill(0) as number[];
  agg.daily.forEach((v, i) => {
    const m = Number(isoFromDayOfYear(agg.year, i).slice(5, 7)) - 1;
    months[m] = (months[m] ?? 0) + v;
  });
  const weekdays = agg.hourWeekday.map((row) => row.reduce((a, b) => a + b, 0));
  let peak: WrappedStats['peak'] = null;
  let peakValue = 0;
  agg.hourWeekday.forEach((row, d) =>
    row.forEach((v, h) => {
      if (v > peakValue) {
        peakValue = v;
        peak = { weekday: d, hour: h };
      }
    }),
  );

  const bestDay = argmax(agg.daily);
  const bestMonth = argmax(months);
  const bestWeekday = argmax(weekdays);

  return {
    year: agg.year,
    source,
    chats: agg.chats,
    messages: agg.messagesHuman + agg.messagesAssistant,
    words: {
      human: agg.wordsHuman,
      assistant: agg.wordsAssistant,
      total: agg.wordsHuman + agg.wordsAssistant,
      ratio: agg.wordsHuman ? Math.round((agg.wordsAssistant / agg.wordsHuman) * 10) / 10 : 0,
    },
    // Cache reads are excluded: they re-count the same context on every turn.
    tokens: { total: realTokens + t.estimated, isEstimate: t.estimated > 0 },
    cost: { usd: apiCostUsd(agg), isEstimate: true },
    energyKwh: energyKwh(agg),
    codeLines: agg.codeLines,
    workHours: Math.round((agg.workSeconds / 3600) * 10) / 10,
    activeDays: agg.daily.filter((v) => v > 0).length,
    streak: longestStreak(agg.daily),
    bestDay: bestDay ? { date: isoFromDayOfYear(agg.year, bestDay.index), messages: bestDay.value } : null,
    bestMonth: bestMonth ? { month: bestMonth.index + 1, messages: bestMonth.value } : null,
    bestWeekday: bestWeekday ? { weekday: bestWeekday.index, messages: bestWeekday.value } : null,
    peak,
    daily: agg.daily,
    hourWeekday: agg.hourWeekday,
    tools: {
      total: toolTotal,
      distinct: Object.keys(agg.toolCalls).length,
      top: (Object.entries(totals) as [keyof typeof totals, number][])
        .filter(([cat, n]) => n > 0 && cat !== 'other')
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([category, calls]) => ({ category, label: CATEGORY_LABELS[category], calls })),
      webSearches: webSearchCount(agg.toolCalls),
      subagents: subagentCount(agg.toolCalls),
    },
    longestChat: agg.longestChat,
    firstActivity: agg.firstActivity,
    typicalResponseSeconds: medianFromHistogram(agg.responseHistogram),
    maxResponseSeconds: Math.round(agg.maxResponseSeconds),
    maxResponseCapped: agg.maxResponseSeconds >= MAX_RESPONSE_SECONDS,
    nightMessages: agg.nightMessages,
    files: agg.files,
    images: agg.images,
    archetype: pickArchetype(agg, source),
  };
}
