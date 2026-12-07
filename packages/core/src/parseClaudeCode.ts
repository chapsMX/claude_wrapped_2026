/**
 * Parser for Claude Code session logs (~/.claude/projects/<project>/<session>.jsonl).
 * Used by the CLI. Feed it every line of every file, then call `finish()`.
 *
 * Format notes (defensive: the format is not a public contract):
 * - One JSON object per line; `type` is "user", "assistant", "summary", "system"…
 * - An assistant reply can be split over several lines that share `message.id`;
 *   its `usage` repeats on each, so messages and tokens are counted once per id.
 * - "user" lines also carry tool results and slash-command plumbing; only lines
 *   with real typed text count as human messages.
 * - `isSidechain: true` lines belong to subagents: their tokens and tool calls
 *   count, their prompts are not human messages.
 */
import type { Aggregate } from './types.ts';
import { countWords, emptyAggregate, recordResponse } from './aggregate.ts';
import { parseTimestamp } from './time.ts';
import { addToolCall, considerLongestChat, inYear, recordHumanMessage } from './record.ts';
import type { ParseOptions } from './parseClaudeAi.ts';
import { codeLinesInText, codeLinesInToolInput } from './code.ts';

interface Block {
  type?: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
}

interface Entry {
  type?: string;
  sessionId?: string;
  timestamp?: string;
  isSidechain?: boolean;
  isMeta?: boolean;
  message?: {
    id?: string;
    role?: string;
    content?: string | Block[];
    usage?: {
      input_tokens?: number;
      output_tokens?: number;
      cache_read_input_tokens?: number;
      cache_creation_input_tokens?: number;
    };
  };
}

const PLUMBING = /^\s*(<command-|<local-command|<system-reminder|<bash-|<user-memory|Caveat:|\[Request interrupted)/;
const FILE_TOOLS = new Set(['Read', 'Edit', 'MultiEdit', 'Write', 'NotebookEdit', 'NotebookRead']);

interface SessionState {
  messages: number;
  firstAt: Date | null;
  pendingHuman: Date | null;
  lastAssistant: Date | null;
}

export interface ClaudeCodeParser {
  addLine(line: string): void;
  addFile(text: string): void;
  finish(): Aggregate;
}

function humanText(content: string | Block[] | undefined): string | null {
  if (typeof content === 'string') return PLUMBING.test(content) ? null : content;
  if (!Array.isArray(content)) return null;
  const texts = content.filter((b) => b.type === 'text' && typeof b.text === 'string').map((b) => b.text as string);
  if (!texts.length) return null;
  const joined = texts.join('\n');
  return PLUMBING.test(joined) ? null : joined;
}

export function createClaudeCodeParser(opts: ParseOptions): ClaudeCodeParser {
  const agg = emptyAggregate(opts.year, opts.timeZone, 'claude-code');
  const sessions = new Map<string, SessionState>();
  const seenAssistant = new Set<string>();
  const files = new Set<string>();

  const session = (id: string): SessionState => {
    let s = sessions.get(id);
    if (!s) {
      s = { messages: 0, firstAt: null, pendingHuman: null, lastAssistant: null };
      sessions.set(id, s);
    }
    return s;
  };

  const closeTurn = (s: SessionState) => {
    if (s.pendingHuman && s.lastAssistant && s.lastAssistant > s.pendingHuman) {
      recordResponse(agg, (s.lastAssistant.getTime() - s.pendingHuman.getTime()) / 1000);
    }
    s.pendingHuman = null;
    s.lastAssistant = null;
  };

  const addEntry = (e: Entry) => {
    const at = parseTimestamp(e.timestamp);
    if (!at || !e.message) return;
    const s = session(e.sessionId ?? 'unknown');

    if (e.type === 'user' && e.message.role === 'user') {
      const content = e.message.content;
      if (Array.isArray(content)) for (const b of content) if (b.type === 'image' && inYear(agg, at)) agg.images += 1;
      if (e.isSidechain || e.isMeta) return;
      const text = humanText(content);
      if (text === null) return;
      closeTurn(s);
      if (!recordHumanMessage(agg, at)) return;
      agg.wordsHuman += countWords(text);
      s.messages += 1;
      s.firstAt ??= at;
      s.pendingHuman = at;
      return;
    }

    if (e.type !== 'assistant' || !inYear(agg, at)) return;
    const id = e.message.id;
    const firstLine = !id || !seenAssistant.has(id);
    if (id) seenAssistant.add(id);

    if (firstLine) {
      const u = e.message.usage;
      if (u) {
        agg.tokens.input += u.input_tokens ?? 0;
        agg.tokens.output += u.output_tokens ?? 0;
        agg.tokens.cacheRead += u.cache_read_input_tokens ?? 0;
        agg.tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
      }
      if (!e.isSidechain) {
        agg.messagesAssistant += 1;
        s.messages += 1;
        s.firstAt ??= at;
      }
    }

    const content = Array.isArray(e.message.content) ? e.message.content : [];
    for (const b of content) {
      if (b.type === 'text' && typeof b.text === 'string' && !e.isSidechain) {
        agg.wordsAssistant += countWords(b.text);
        agg.codeLines += codeLinesInText(b.text);
      }
      if (b.type === 'tool_use') {
        addToolCall(agg, b.name);
        agg.codeLines += codeLinesInToolInput(b.name, b.input);
        const path = b.input?.file_path ?? b.input?.notebook_path;
        if (typeof b.name === 'string' && FILE_TOOLS.has(b.name) && typeof path === 'string') files.add(path);
      }
    }
    if (!e.isSidechain) s.lastAssistant = at;
  };

  return {
    addLine(line: string) {
      const t = line.trim();
      if (!t || t[0] !== '{') return;
      try {
        addEntry(JSON.parse(t) as Entry);
      } catch {
        /* skip malformed lines */
      }
    },
    addFile(text: string) {
      for (const line of text.split('\n')) this.addLine(line);
    },
    finish() {
      for (const s of sessions.values()) {
        closeTurn(s);
        if (s.messages > 0) {
          agg.chats += 1;
          considerLongestChat(agg, s.messages, s.firstAt);
        }
      }
      agg.files = files.size;
      return agg;
    },
  };
}
