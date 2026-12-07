/// <reference lib="webworker" />
/**
 * Runs off the main thread. Reads the claude.ai export (only conversations.json)
 * and Claude Code session logs (.jsonl), and posts back one Aggregate per source
 * (counters only). No chat text leaves this worker; nothing goes over the network.
 */
import { Unzip, UnzipInflate, type UnzipFile } from 'fflate';
import { createClaudeCodeParser, mergeAggregates, parseClaudeAiExport, type Aggregate } from '@cwrapped/core';

export type WorkerRequest = { claudeAi: File[]; claudeCode: File[]; year: number; timeZone: string };
export type WorkerResponse =
  | { type: 'progress'; phase: 'unzip' | 'parse' | 'code'; ratio: number }
  | { type: 'done'; claudeAi: Aggregate | null; claudeCode: Aggregate | null; warnings: string[] }
  | { type: 'error'; message: string };

declare const self: DedicatedWorkerGlobalScope;
const post = (m: WorkerResponse) => self.postMessage(m);

class UserError extends Error {}

const TARGET = /(^|\/)conversations\.json$/i;

/** Throttled progress over all input bytes. */
function progressTracker(total: number) {
  let done = 0;
  let last = 0;
  return (phase: 'unzip' | 'parse' | 'code', bytes: number) => {
    done += bytes;
    const now = performance.now();
    if (now - last > 80) {
      last = now;
      post({ type: 'progress', phase, ratio: total ? Math.min(1, done / total) : 0 });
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
    tick('unzip', value.length);
    if (finished) {
      void reader.cancel();
      tick('unzip', file.size - read);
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
  let result: Aggregate | null = null;
  for (const file of files) {
    let bytes: Uint8Array;
    if (/\.json$/i.test(file.name)) {
      bytes = new Uint8Array(await file.arrayBuffer());
      tick('unzip', file.size);
    } else bytes = await extractConversations(file, tick);
    post({ type: 'progress', phase: 'parse', ratio: 0 });

    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new UserError(`No pudimos leer conversations.json de ${file.name}. Vuelve a descargar el export.`);
    }
    if (!Array.isArray(data)) throw new UserError(`${file.name} no parece un export de claude.ai.`);
    let agg: Aggregate;
    try {
      agg = parseClaudeAiExport(data, { year, timeZone });
    } catch (err) {
      throw new UserError(err instanceof Error ? err.message : 'No pudimos leer tu export.');
    }
    // Large exports can come in several parts (conversations-000, -001…): they add up.
    result = result ? mergeAggregates(result, agg) : agg;
  }
  return result!;
}

async function readClaudeCode(files: File[], year: number, timeZone: string, tick: ReturnType<typeof progressTracker>): Promise<Aggregate> {
  const parser = createClaudeCodeParser({ year, timeZone });
  for (const file of files) {
    const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (buf + value).split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) parser.addLine(line);
      tick('code', value.length);
    }
    if (buf) parser.addLine(buf);
  }
  return parser.finish();
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { claudeAi, claudeCode, year, timeZone } = e.data;
  const total = [...claudeAi, ...claudeCode].reduce((a, f) => a + f.size, 0);
  const tick = progressTracker(total);
  const warnings: string[] = [];
  let ai: Aggregate | null = null;
  let code: Aggregate | null = null;

  try {
    if (claudeAi.length) {
      ai = await readClaudeAi(claudeAi, year, timeZone, tick);
      if (ai.messagesHuman === 0) {
        ai = null;
        const msg = `Tu export de claude.ai no tiene mensajes de ${year}.`;
        if (!claudeCode.length) throw new UserError(`${msg} Si acabas de pedirlo, revisa que sea de tu cuenta actual.`);
        warnings.push(msg);
      }
    }
    if (claudeCode.length) {
      code = await readClaudeCode(claudeCode, year, timeZone, tick);
      if (code.messagesHuman === 0) {
        code = null;
        const msg = `Tu carpeta de Claude Code no tiene sesiones de ${year}.`;
        if (!ai) throw new UserError(msg);
        warnings.push(msg);
      }
    }
    post({ type: 'done', claudeAi: ai, claudeCode: code, warnings });
  } catch (err) {
    const message =
      err instanceof UserError
        ? err.message
        : err instanceof RangeError
          ? 'Tus datos son demasiado grandes para este navegador. Prueba en Chrome o en una compu con más memoria.'
          : 'Algo falló al procesar tus archivos. Intenta de nuevo.';
    post({ type: 'error', message });
  }
};
