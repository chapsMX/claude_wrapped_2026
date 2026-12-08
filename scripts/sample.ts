/**
 * Run the stats engine on local files and print the result.
 *   npm run sample -- --zip path/to/conversations.json [--cc path/to/dir-or-file.jsonl] [--tz America/Mexico_City]
 * claude.ai and Claude Code are separate Wrappeds: each one prints on its own.
 * Reads only counts; prints no message text.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createClaudeCodeParser, deriveStats, parseClaudeAiExport, type Aggregate } from '../packages/core/src/index.ts';

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const year = Number(arg('year') ?? 2026);
const timeZone = arg('tz') ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

function jsonlFiles(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.jsonl'))
    .map((f) => join(path, f));
}

const parts: Aggregate[] = [];
const zip = arg('zip');
if (zip) parts.push(parseClaudeAiExport(JSON.parse(readFileSync(zip, 'utf8')), { year, timeZone }));
const cc = arg('cc');
if (cc) {
  const p = createClaudeCodeParser({ year, timeZone });
  for (const f of jsonlFiles(cc)) p.addFile(readFileSync(f, 'utf8'));
  parts.push(p.finish());
}
if (!parts.length) throw new Error('Pasa --zip y/o --cc');

const full = args.includes('--full');
for (const agg of parts) {
  const stats = deriveStats(agg);
  const { daily, hourWeekday, ...rest } = stats;
  // --full incluye daily y hourWeekday (solo conteos), útil para renders de muestra.
  console.log(JSON.stringify(full ? stats : rest, null, full ? 0 : 2));
  console.log('daily sum', daily.reduce((a, b) => a + b, 0), '· tool names', Object.keys(agg.toolCalls).length);
}
