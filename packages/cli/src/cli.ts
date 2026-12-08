/**
 * npx claude-code-wrapped-2026
 * Counts your Claude Code sessions on this computer and opens your Wrapped with
 * the numbers in the link's #, which browsers never send to any server.
 */
import { spawn } from 'node:child_process';
import { deriveStats } from '@cwrapped/core';
import {
  aggregateFiles, encodePayload, findProjectDirs, fmtCompact, fmtHours, fmtInt, listSessionFiles, parseArgs,
  validTimeZone, wrappedUrl, YEAR,
} from './lib.ts';

declare const __VERSION__: string;
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: string) => (s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const lime = paint('38;2;198;255;61');
const dim = paint('2');
const bold = paint('1');

const HELP = `
${bold(`Claude Code Wrapped ${YEAR}`)}  ${dim('· no afiliado a Anthropic')}

Cuenta tus sesiones de Claude Code en tu compu y abre tu Wrapped.
Tus chats nunca salen de tu compu: solo viajan los números, en el # del link.

${bold('Uso')}
  npx claude-code-wrapped-2026 [opciones]

${bold('Opciones')}
  --dir <carpeta>   Dónde están tus sesiones (por defecto ~/.claude/projects)
  --tz <zona>       Zona horaria, ej. America/Mexico_City (por defecto la de tu compu)
  --no-open         No abrir el navegador; solo imprimir el link
  -v, --version     Versión
  -h, --help        Esta ayuda
`;

function openBrowser(url: string): Promise<boolean> {
  const [cmd, args] =
    process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
    : ['xdg-open', [url]];
  return new Promise((done) => {
    try {
      const child = spawn(cmd, args as string[], { stdio: 'ignore', detached: true });
      child.once('error', () => done(false));
      child.once('spawn', () => {
        child.unref();
        done(true);
      });
    } catch {
      done(false);
    }
  });
}

function fail(msg: string): never {
  console.error(`\n  ${msg}\n`);
  process.exit(1);
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    fail((e as Error).message);
  }
  if (opts.help) return void console.log(HELP);
  if (opts.version) return void console.log(VERSION);

  const timeZone = opts.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!validTimeZone(timeZone)) fail(`No reconozco la zona horaria "${timeZone}". Ejemplo: --tz America/Mexico_City`);

  console.log(`\n  ${bold(`Claude Code Wrapped ${lime(String(YEAR))}`)}  ${dim('· no afiliado a Anthropic')}\n`);

  const dirs = findProjectDirs(opts.dir);
  if (!dirs.length) {
    fail(
      opts.dir
        ? `No encontré la carpeta ${opts.dir}.`
        : 'No encontré tus sesiones de Claude Code (~/.claude/projects).\n  Si están en otro lado, usa --dir <carpeta>.',
    );
  }
  const files = listSessionFiles(dirs);
  if (!files.length) fail(`No hay sesiones (.jsonl) en ${dirs.join(', ')}.`);

  const tty = process.stderr.isTTY;
  const agg = await aggregateFiles(files, timeZone, (done) => {
    if (tty && (done === files.length || done % 10 === 0)) process.stderr.write(`\r  ${dim(`leyendo sesiones… ${done}/${files.length}`)}`);
  });
  if (tty) process.stderr.write('\r\x1b[2K');

  const stats = deriveStats(agg);
  if (!stats.activeDays) fail(`Leí ${fmtInt(files.length)} sesiones, pero ninguna es de ${YEAR} (zona horaria ${timeZone}).`);

  const rows: [string, string][] = [
    ['claude trabajó para ti', fmtHours(stats.workHours)],
    ['líneas de código', fmtCompact(stats.codeLines)],
    ['sesiones', fmtInt(stats.chats)],
    ['tokens', fmtCompact(stats.tokens.total)],
    ['días activo', fmtInt(stats.activeDays)],
  ];
  for (const [k, v] of rows) console.log(`  ${dim(`// ${k}`.padEnd(28))}${k === 'tokens' ? lime(bold(v)) : bold(v)}`);
  console.log(`  ${dim('// arquetipo'.padEnd(28))}${bold(stats.archetype.name)}\n`);

  const url = wrappedUrl(opts.url, encodePayload(agg));
  const opened = opts.open && (await openBrowser(url));
  if (opened) {
    console.log(`  ${lime('→')} Abriendo tu Wrapped en el navegador…`);
    console.log(dim('  ¿No se abrió? Corre de nuevo con --no-open para ver el link.\n'));
  } else {
    console.log(`  ${lime('→')} Abre este link para ver tu Wrapped:`);
    console.log(`  ${url}\n`);
  }
  console.log(dim('  Tus chats no salieron de tu compu. Los números viajan en el # del link,'));
  console.log(dim('  y el navegador no lo manda a ningún servidor.\n'));
}

main().catch((e) => fail(`Algo falló: ${(e as Error).message}`));
