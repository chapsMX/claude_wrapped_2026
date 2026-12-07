/**
 * Lines of code Claude wrote: non-empty lines in fenced code blocks of its
 * replies, plus code it wrote through tools (files, edits, code execution).
 * Shell commands are not counted. Only the count is kept, never the code.
 */

const FENCE = /```[^\n]*\n([\s\S]*?)```/g;

export function countLines(text: string): number {
  let n = 0;
  for (const line of text.split('\n')) if (line.trim()) n += 1;
  return n;
}

export function codeLinesInText(text: string): number {
  if (!text.includes('```')) return 0;
  let n = 0;
  for (const m of text.matchAll(FENCE)) n += countLines(m[1] ?? '');
  return n;
}

/** Tool input fields that hold code or file contents Claude wrote. */
const CODE_FIELDS = ['code', 'file_text', 'new_str', 'new_string', 'new_source', 'widget_code'];
/** `content` only means file contents for these tools. */
const CONTENT_TOOLS = /^(Write|create_file|artifacts?)$/;

export function codeLinesInToolInput(name: unknown, input: unknown): number {
  if (!input || typeof input !== 'object') return 0;
  const o = input as Record<string, unknown>;
  let n = 0;
  for (const k of CODE_FIELDS) if (typeof o[k] === 'string') n += countLines(o[k] as string);
  if (typeof name === 'string' && CONTENT_TOOLS.test(name) && typeof o.content === 'string') n += countLines(o.content);
  if (Array.isArray(o.edits)) {
    for (const e of o.edits) {
      if (e && typeof e === 'object' && typeof (e as Record<string, unknown>).new_string === 'string') {
        n += countLines((e as Record<string, string>).new_string!);
      }
    }
  }
  return n;
}
