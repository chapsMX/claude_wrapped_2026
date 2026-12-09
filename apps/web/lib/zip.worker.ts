/// <reference lib="webworker" />
/**
 * Runs off the main thread. Reads one source: the claude.ai export (only
 * conversations.json) or Claude Code session logs (.jsonl), and posts back its
 * Aggregate (counters only). No chat text leaves this worker; nothing goes over the network.
 */
import { Unzip, UnzipInflate, type UnzipFile } from 'fflate';
import type { RejectReason } from './analytics';
import { createClaudeCodeParser, parseClaudeAiExport, type Aggregate, type Source } from '@cwrapped/core';

export type WorkerRequest = { source: Source; files: File[]; year: number; timeZone: string };
/** Steps the worker goes through, in order. `derived` (deriveStats) happens on the page. */
export type WorkerPhase = 'reading' | 'parsing' | 'aggregated';
export type WorkerResponse =
  | { type: 'phase'; phase: WorkerPhase }
  /** Share of the input bytes read (0–1), throttled. */
  | { type: 'progress'; ratio: number }
  | { type: 'done'; aggregate: Aggregate }
  | { type: 'error'; message: string; reason: RejectReason };

declare const self: DedicatedWorkerGlobalScope;
const post = (m: WorkerResponse) => self.postMessage(m);

class UserError extends Error {
  constructor(
    message: string,
    readonly reason: RejectReason = 'parse_error',
  ) {
    super(message);
  }
}

const TARGET = /(^|\/)conversations\.json$/i;

/** Throttled progress over all input bytes. */
function progressTracker(total: number) {
  let done = 0;
  let last = 0;
  return (bytes: number) => {
    done += bytes;
    const now = performance.now();
    if (now - last > 80) {
      last = now;
      post({ type: 'progress', ratio: total ? Math.min(1, done / total) : 0 });
    }
  };
}

async function extractConversations(file: File, tick: ReturnType<typeof progressTracker>): Promise<Uint8Array> {
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (magic[0] !== 0x50 || magic[1] !== 0x4b) {
    throw new UserError(`${file.name} no es un ZIP. Sube el conversations-000.zip tal como lo bajaste.`);
  }
  const chunks: Uint8Array[] = [];
  let found = false;
  let finished = false;
  let failure: unknown = null;

  const unzip = new Unzip((entry: UnzipFile) => {
    if (found || !TARGET.test(entry.name)) return;
    found = true;
    entry.ondata = (err, data, final) => {
      if (err) failure = err;
      else {
        chunks.push(data);
        if (final) finished = true;
      }
    };
    entry.start();
  });
  unzip.register(UnzipInflate);

  const reader = file.stream().getReader();
  let read = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      unzip.push(new Uint8Array(0), true);
      break;
    }
    read += value.length;
    try {
      unzip.push(value);
    } catch {
      throw new UserError(`${file.name} no es un ZIP válido. Vuelve a descargarlo.`);
    }
    if (failure) throw new UserError(`${file.name} está dañado. Vuelve a descargarlo.`);
    tick(value.length);
    if (finished) {
      void reader.cancel();
      tick(file.size - read);
      break;
    }
  }

  if (!found) {
    throw new UserError(
      `No encontramos conversations.json en ${file.name}. Del export de Claude, el que sirve es conversations-000.zip.`,
    );
  }
  if (!finished) throw new UserError(`${file.name} está incompleto. Vuelve a descargarlo.`);

  const total = chunks.reduce((a, c) => a + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

async function readClaudeAi(files: File[], year: number, timeZone: string, tick: ReturnType<typeof progressTracker>): Promise<Aggregate> {
  // Large exports can come in several parts (conversations-000, -001…): their
  // conversations are read as one list, so it is still a single parse.
  const conversations: unknown[] = [];
  for (const file of files) {
    let bytes: Uint8Array;
    if (/\.json$/i.test(file.name)) {
      bytes = new Uint8Array(await file.arrayBuffer());
      tick(file.size);
    } else bytes = await extractConversations(file, tick);
    post({ type: 'phase', phase: 'parsing' });

    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new UserError(`No pudimos leer conversations.json de ${file.name}. Vuelve a descargar el export.`);
    }
    if (!Array.isArray(data)) throw new UserError(`${file.name} no parece un export de claude.ai.`);
    for (const c of data) conversations.push(c);
  }
  try {
    return parseClaudeAiExport(conversations, { year, timeZone });
  } catch (err) {
    throw new UserError(err instanceof Error ? err.message : 'No pudimos leer tu export.');
  }
}

async function readClaudeCode(files: File[], year: number, timeZone: string, tick: ReturnType<typeof progressTracker>): Promise<Aggregate> {
  const parser = createClaudeCodeParser({ year, timeZone });
  let parsing = false;
  for (const file of files) {
    const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (buf + value).split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) parser.addLine(line);
      if (!parsing) {
        // Logs are read and parsed line by line, so parsing starts with the first chunk.
        parsing = true;
        post({ type: 'phase', phase: 'parsing' });
      }
      tick(value.length);
    }
    if (buf) parser.addLine(buf);
  }
  return parser.finish();
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { source, files, year, timeZone } = e.data;
  const tick = progressTracker(files.reduce((a, f) => a + f.size, 0));
  post({ type: 'phase', phase: 'reading' });

  try {
    if (source === 'claude-ai') {
      const aggregate = await readClaudeAi(files, year, timeZone, tick);
      if (aggregate.messagesHuman === 0) {
        throw new UserError(`Tu export de claude.ai no tiene mensajes de ${year}. Si acabas de pedirlo, revisa que sea de tu cuenta actual.`, 'no_2026_data');
      }
      post({ type: 'phase', phase: 'aggregated' });
      post({ type: 'done', aggregate });
    } else {
      const aggregate = await readClaudeCode(files, year, timeZone, tick);
      if (aggregate.messagesHuman === 0) throw new UserError(`Tu carpeta de Claude Code no tiene sesiones de ${year}.`, 'no_2026_data');
      post({ type: 'phase', phase: 'aggregated' });
      post({ type: 'done', aggregate });
    }
  } catch (err) {
    const message =
      err instanceof UserError
        ? err.message
        : err instanceof RangeError
          ? 'Tus datos son demasiado grandes para este navegador. Prueba en Chrome o en una compu con más memoria.'
          : 'Algo falló al procesar tus archivos. Intenta de nuevo.';
    const reason: RejectReason = err instanceof UserError ? err.reason : err instanceof RangeError ? 'too_large' : 'parse_error';
    post({ type: 'error', message, reason });
  }
};
