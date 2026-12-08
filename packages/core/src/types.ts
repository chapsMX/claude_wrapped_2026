/**
 * Data model for Claude Wrapped.
 *
 * Every parser (claude.ai export ZIP, Claude Code logs) produces an `Aggregate`:
 * plain, summable counters only. claude.ai and Claude Code are two separate
 * Wrappeds: an aggregate holds one source, and `deriveStats` refuses a mix.
 * (`mergeAggregates` still exists for same-source parts, but the web no longer
 * uses it.) The display-ready numbers (`WrappedStats`) are always derived from
 * an aggregate with `deriveStats`, never stored.
 *
 * No message text ever leaves the parser: aggregates hold counts, never content.
 */

export type Source = 'claude-ai' | 'claude-code';

export interface TokenCounts {
  /** Real token usage reported by Claude Code. */
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  /** Estimated from text length (claude.ai exports carry no token counts). */
  estimated: number;
  /** claude.ai estimate: visible conversation re-sent as input on each reply. */
  estimatedContext: number;
  /** claude.ai estimate: Claude's visible text and thinking. */
  estimatedOutput: number;
}

export interface Aggregate {
  schema: 1;
  year: number;
  timeZone: string;
  sources: Source[];

  /** Conversations (claude.ai) or sessions (Claude Code) with activity in `year`. */
  chats: number;
  messagesHuman: number;
  messagesAssistant: number;
  wordsHuman: number;
  wordsAssistant: number;
  tokens: TokenCounts;

  /** Seconds from each human message until Claude finished answering it. */
  workSeconds: number;
  /** Response durations, bucketed: key = whole seconds (<= 600) or `m<minutes>` beyond. */
  responseHistogram: Record<string, number>;
  maxResponseSeconds: number;

  /** Human messages per day of `year`, index 0 = Jan 1 (local time). */
  daily: number[];
  /** Human messages by weekday (0 = Monday) and hour (0-23), local time. */
  hourWeekday: number[][];
  /** Human messages between 00:00 and 05:59 local time. */
  nightMessages: number;

  /** Tool calls by raw tool name. Categories are derived later. */
  toolCalls: Record<string, number>;
  files: number;
  images: number;
  /** Non-empty lines of code Claude wrote (code blocks + file/code tools). */
  codeLines: number;

  longestChat: { messages: number; date: string | null };
  /** ISO date (YYYY-MM-DD, local) of the first human message in `year`. */
  firstActivity: string | null;
}

export type ToolCategory =
  | 'dev'
  | '3d'
  | 'web'
  | 'browser'
  | 'docs'
  | 'design'
  | 'files'
  | 'other';

export type ArchetypeId =
  | 'escultor'
  | 'dev'
  | 'investigador'
  | 'navegante'
  | 'escritor'
  | 'disenador'
  | 'buho'
  | 'conversador'
  // Claude Code
  | 'refactorizador'
  | 'explorador'
  | 'operador'
  | 'constructor'
  | 'delegador';

export interface Archetype {
  id: ArchetypeId;
  name: string;
  description: string;
}

/** Display-ready numbers for the free card, the packaging and the PDF. */
export interface WrappedStats {
  year: number;
  /** One Wrapped per service: claude.ai or Claude Code. */
  source: Source;
  chats: number;
  messages: number;
  words: { human: number; assistant: number; total: number; ratio: number };
  tokens: { total: number; isEstimate: boolean };
  /** What the same tokens would cost on the API (USD, Sonnet-class price). */
  cost: { usd: number; isEstimate: boolean };
  /** Rough energy estimate in kWh. */
  energyKwh: number;
  codeLines: number;
  workHours: number;
  activeDays: number;
  streak: number;
  bestDay: { date: string; messages: number } | null;
  bestMonth: { month: number; messages: number } | null;
  bestWeekday: { weekday: number; messages: number } | null;
  peak: { weekday: number; hour: number } | null;
  daily: number[];
  hourWeekday: number[][];
  tools: {
    total: number;
    distinct: number;
    top: { category: ToolCategory; label: string; calls: number }[];
    webSearches: number;
    /** Subagents launched (Claude Code `Task` / `Agent`). */
    subagents: number;
  };
  longestChat: { messages: number; date: string | null };
  firstActivity: string | null;
  typicalResponseSeconds: number | null;
  maxResponseSeconds: number;
  /** The longest answer hit MAX_RESPONSE_SECONDS: the real value is "1 h or more". */
  maxResponseCapped: boolean;
  nightMessages: number;
  files: number;
  images: number;
  archetype: Archetype;
}
