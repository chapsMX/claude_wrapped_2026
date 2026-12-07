/**
 * Parser for the claude.ai data export: the `conversations.json` file inside
 * `conversations-000.zip`. Takes the already-parsed JSON array; unzipping and
 * JSON parsing happen in the caller (browser or Node).
 */
import type { Aggregate } from './types.ts';
import { countWords, emptyAggregate, estimateTokens, recordResponse } from './aggregate.ts';
import { parseTimestamp } from './time.ts';
import { addToolCall, considerLongestChat, inYear, recordHumanMessage } from './record.ts';
import { codeLinesInText, codeLinesInToolInput } from './code.ts';

interface ContentBlock {
  type?: string;
  text?: string;
  thinking?: string;
  name?: string;
  input?: unknown;
  start_timestamp?: string;
  stop_timestamp?: string;
}

interface ChatMessage {
  sender?: string;
  created_at?: string;
  content?: ContentBlock[];
  text?: string;
  files?: unknown[];
  attachments?: unknown[];
}

interface Conversation {
  created_at?: string;
  chat_messages?: ChatMessage[];
}

export interface ParseOptions {
  year: number;
  timeZone: string;
}

function textOf(m: ChatMessage): string {
  const blocks = Array.isArray(m.content) ? m.content : [];
  const texts = blocks.filter((b) => b.type === 'text' && typeof b.text === 'string').map((b) => b.text as string);
  if (texts.length) return texts.join('\n');
  return blocks.length ? '' : typeof m.text === 'string' ? m.text : '';
}

/** Latest moment Claude was still producing this message. */
function finishedAt(m: ChatMessage): Date | null {
  let latest: Date | null = null;
  for (const b of m.content ?? []) {
    const d = parseTimestamp(b.stop_timestamp);
    if (d && (!latest || d > latest)) latest = d;
  }
  return latest;
}

export function isClaudeAiExport(data: unknown): data is Conversation[] {
  return Array.isArray(data) && data.length > 0 && typeof data[0] === 'object' && data[0] !== null && 'chat_messages' in data[0];
}

export function parseClaudeAiExport(data: unknown, opts: ParseOptions): Aggregate {
  if (!Array.isArray(data)) throw new Error('El archivo no parece un export de Claude (se esperaba una lista de conversaciones).');
  const agg = emptyAggregate(opts.year, opts.timeZone, 'claude-ai');
  let chars = 0;
  let contextChars = 0;
  let outputChars = 0;

  for (const conv of data as Conversation[]) {
    const messages = [...(conv.chat_messages ?? [])].sort((a, b) =>
      String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
    );
    let inYearCount = 0;
    let pendingHuman: Date | null = null;
    /** Visible conversation so far: what each reply has to read again. */
    let running = 0;

    for (const m of messages) {
      const created = parseTimestamp(m.created_at);
      if (!created) continue;

      if (m.sender === 'human') {
        pendingHuman = null;
        const text = textOf(m);
        running += text.length;
        if (!recordHumanMessage(agg, created)) continue;
        inYearCount += 1;
        pendingHuman = created;
        agg.wordsHuman += countWords(text);
        chars += text.length;
        agg.files += Array.isArray(m.files) ? m.files.length : 0;
        for (const b of m.content ?? []) if (b.type === 'image') agg.images += 1;
        continue;
      }

      if (m.sender !== 'assistant') continue;
      const text = textOf(m);
      if (!inYear(agg, created)) {
        running += text.length;
        continue;
      }
      inYearCount += 1;
      agg.messagesAssistant += 1;
      agg.wordsAssistant += countWords(text);
      agg.codeLines += codeLinesInText(text);
      chars += text.length;
      contextChars += running;
      let produced = text.length;
      for (const b of m.content ?? []) {
        if (b.type === 'thinking' && typeof b.thinking === 'string') {
          chars += b.thinking.length;
          produced += b.thinking.length;
        } else if (b.type === 'tool_use') {
          addToolCall(agg, b.name);
          agg.codeLines += codeLinesInToolInput(b.name, b.input);
        } else if (b.type === 'image') agg.images += 1;
      }
      outputChars += produced;
      running += text.length;
      agg.files += Array.isArray(m.files) ? m.files.length : 0;
      if (pendingHuman) {
        const end = finishedAt(m);
        if (end) recordResponse(agg, (end.getTime() - pendingHuman.getTime()) / 1000);
        pendingHuman = null;
      }
    }

    if (inYearCount > 0) {
      agg.chats += 1;
      considerLongestChat(agg, inYearCount, parseTimestamp(conv.created_at));
    }
  }

  agg.tokens.estimated = estimateTokens(chars);
  agg.tokens.estimatedContext = estimateTokens(contextChars);
  agg.tokens.estimatedOutput = estimateTokens(outputChars);
  return agg;
}
