import type { ToolCategory } from './types.ts';

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  dev: 'código',
  '3d': '3d',
  web: 'web',
  browser: 'navegador',
  docs: 'docs',
  design: 'diseño',
  files: 'archivos',
  other: 'otros',
};

const DEV = new Set([
  'bash_tool', 'Bash', 'BashOutput', 'KillShell', 'create_file', 'str_replace', 'str_replace_based_edit_tool',
  'Write', 'Edit', 'MultiEdit', 'Read', 'view', 'NotebookEdit', 'NotebookRead', 'Glob', 'Grep', 'LS',
  'repl', 'code_execution',
]);
const WEB = new Set(['web_search', 'web_fetch', 'WebSearch', 'WebFetch', 'google_search', 'research']);
const FILES = new Set(['present_files', 'SendUserFile', 'device_stage_files', 'device_commit_files']);

/** Map a raw tool name (claude.ai or Claude Code, MCP included) to a category. */
export function categorize(name: string): ToolCategory {
  const n = name.toLowerCase();
  const tail = name.split('__').pop() ?? name;
  if (/blender|fusion360|openscad|onshape|freecad|rhino|cinema4d|three_?d|_3d|3d_/.test(n)) return '3d';
  if (DEV.has(name) || DEV.has(tail) || /device_bash|terminal|shell|github|git_/.test(n)) return 'dev';
  if (WEB.has(name) || WEB.has(tail) || /web_?search|web_?fetch|perplexity|exa_|tavily/.test(n)) return 'web';
  if (/browser|chrome|playwright|puppeteer|computer_|navigate/.test(n)) return 'browser';
  if (/claude_docs|google_docs|notion|google_drive|drive__|confluence|obsidian/.test(n)) return 'docs';
  if (/artifact|visualize|show_widget|figma|canva|adobe|image_generat|design/.test(n)) return 'design';
  if (FILES.has(name) || FILES.has(tail)) return 'files';
  return 'other';
}

export function categoryTotals(toolCalls: Record<string, number>): Record<ToolCategory, number> {
  const out: Record<ToolCategory, number> = { dev: 0, '3d': 0, web: 0, browser: 0, docs: 0, design: 0, files: 0, other: 0 };
  for (const [name, calls] of Object.entries(toolCalls)) out[categorize(name)] += calls;
  return out;
}

export function webSearchCount(toolCalls: Record<string, number>): number {
  let n = 0;
  for (const [name, calls] of Object.entries(toolCalls)) if (/web_?search|google_search/i.test(name)) n += calls;
  return n;
}

export function subagentCount(toolCalls: Record<string, number>): number {
  return (toolCalls.Task ?? 0) + (toolCalls.Agent ?? 0);
}
