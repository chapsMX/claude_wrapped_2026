/**
 * Pieces of the CLI that don't touch the terminal: finding the session logs,
 * reading them, and building the link. Everything stays on this computer.
 */
import { createReadStream, existsSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { deflateRawSync } from 'node:zlib';
import { createClaudeCodeParser, type Aggregate } from '@cwrapped/core';

export const YEAR = 2026;
export const SITE = 'https://www.antwrapped.com';

export interface Options {
  dir?: string;
  tz?: string;
  open: boolean;
  url: string;
  help: boolean;
  version: boolean;
}

export function parseArgs(argv: string[]): Options {
  const o: Options = { open: true, url: SITE, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const [flag, inline] = a.startsWith('--') && a.includes('=') ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a, undefined];
    const value = () => {
      const v = inline ?? argv[++i];
      if (v === undefined || v.startsWith('-')) throw new Error(`Falta el valor de ${flag}.`);
      return v;
    };
    switch (flag) {
      case '--dir': o.dir = value(); break;
      case '--tz': o.tz = value(); break;
      case '--url': o.url = value().replace(/\/+$/, ''); break;
      case '--no-open': o.open = false; break;
      case '-h': case '--help': o.help = true; break;
      case '-v': case '--version': o.version = true; break;
      default: throw new Error(`No conozco la opción ${a}. Usa --help para ver las opciones.`);
    }
  }
  if (!/^https?:\/\/[^\s#]+$/.test(o.url)) throw new Error('--url tiene que ser un link http(s).');
  return o;
}

export function validTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const isDir = (p: string) => {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
};

/**
 * The projects/ folders that hold Claude Code session logs. With --dir, accepts
 * the .claude folder, its projects folder, or any folder of .jsonl files.
 */
export function findProjectDirs(dir?: string, env: NodeJS.ProcessEnv = process.env, home = homedir()): string[] {
  const roots = dir
    ? [resolve(dir)]
    : [env.CLAUDE_CONFIG_DIR, join(home, '.claude'), join(home, '.config', 'claude')].filter((p): p is string => !!p);
  const out = new Map<string, string>();
  for (const root of roots) {
    if (!isDir(root)) continue;
    const projects = join(root, 'projects');
    const pick = isDir(projects) ? projects : dir ? root : null;
    if (pick) out.set(realpathSync(pick), pick);
  }
  return [...out.values()];
}

/** Every .jsonl under a projects folder, as deep as the web looks (4 levels). */
export function listSessionFiles(dirs: string[], depth = 4): string[] {
  const files: string[] = [];
  const walk = (dir: string, left: number) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = join(dir, e.name);
      if (e.isFile() && e.name.endsWith('.jsonl')) files.push(p);
      else if (e.isDirectory() && left > 0) walk(p, left - 1);
    }
  };
  for (const d of dirs) walk(d, depth);
  return files.sort();
}

/** Reads the logs line by line (big files never load whole) and returns the counters. */
export async function aggregateFiles(files: string[], timeZone: string, onFile?: (done: number) => void): Promise<Aggregate> {
  const parser = createClaudeCodeParser({ year: YEAR, timeZone });
  let done = 0;
  for (const f of files) {
    if (existsSync(f)) {
      const rl = createInterface({ input: createReadStream(f, { encoding: 'utf8' }), crlfDelay: Infinity });
      for await (const line of rl) parser.addLine(line);
    }
    onFile?.(++done);
  }
  return parser.finish();
}

/**
 * Same contract as encodeAggregate in core (base64url of deflate-raw JSON), with
 * node:zlib so it also runs on Node versions whose CompressionStream lacks deflate-raw.
 */
export function encodePayload(agg: Aggregate): string {
  return deflateRawSync(Buffer.from(JSON.stringify(agg), 'utf8')).toString('base64url');
}

export const wrappedUrl = (base: string, payload: string) => `${base}/claude-code#d=${payload}`;

// Terminal formatting, the same as apps/web/lib/format.ts so both show the same
// figures (the numbers themselves come from deriveStats).
const int = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
export const fmtInt = (n: number) => int.format(n);
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${oneDecimal.format(Math.floor(n / 100_000) / 10)}M`;
  if (n >= 10_000) return `${int.format(Math.floor(n / 1000))}K`;
  return int.format(n);
}
export const fmtHours = (h: number) => `${oneDecimal.format(h)} h`;
