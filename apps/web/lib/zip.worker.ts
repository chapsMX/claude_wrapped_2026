/// <reference lib="webworker" />
/**
 * Runs off the main thread: streams the export ZIP, pulls out only
 * conversations.json, parses it and posts back the Aggregate (counters only).
 * No chat text ever leaves this worker, and nothing is sent over the network.
 */
import { Unzip, UnzipInflate, type UnzipFile } from 'fflate';
import { parseClaudeAiExport, type Aggregate } from '@cwrapped/core';

export type WorkerRequest = { file: File; year: number; timeZone: string };
export type WorkerResponse =
  | { type: 'progress'; phase: 'unzip' | 'parse'; ratio: number }
  | { type: 'done'; aggregate: Aggregate }
  | { type: 'error'; message: string };

declare const self: DedicatedWorkerGlobalScope;
const post = (m: WorkerResponse) => self.postMessage(m);

class UserError extends Error {}

const TARGET = /(^|\/)conversations\.json$/i;

async function extractConversations(file: File): Promise<Uint8Array> {
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (magic[0] !== 0x50 || magic[1] !== 0x4b) {
    throw new UserError('Ese archivo no es un ZIP. Sube el conversations-000.zip tal como llegó en el correo de Claude.');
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
  let lastPost = 0;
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
      throw new UserError('Ese archivo no es un ZIP válido. Sube el conversations-000.zip tal como llegó en el correo.');
    }
    if (failure) throw new UserError('El ZIP está dañado. Vuelve a descargarlo del correo de Claude.');
    if (finished) {
      void reader.cancel();
      break;
    }
    const now = performance.now();
    if (now - lastPost > 80) {
      lastPost = now;
      post({ type: 'progress', phase: 'unzip', ratio: read / file.size });
    }
  }

  if (!found) {
    throw new UserError(
      'No encontramos conversations.json en ese ZIP. Del correo de Claude, sube el archivo que se llama conversations-000.zip (los demás no sirven aquí).',
    );
  }
  if (!finished) throw new UserError('El ZIP está incompleto. Vuelve a descargarlo del correo de Claude.');

  const total = chunks.reduce((a, c) => a + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { file, year, timeZone } = e.data;
  try {
    const isJson = /\.json$/i.test(file.name);
    const bytes = isJson ? new Uint8Array(await file.arrayBuffer()) : await extractConversations(file);
    post({ type: 'progress', phase: 'parse', ratio: 0 });

    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new UserError('conversations.json no se pudo leer. Vuelve a descargar el export.');
    }
    if (!Array.isArray(data)) {
      throw new UserError('Ese archivo no parece un export de claude.ai. Sube conversations-000.zip.');
    }

    let aggregate: Aggregate;
    try {
      aggregate = parseClaudeAiExport(data, { year, timeZone });
    } catch (err) {
      throw new UserError(err instanceof Error ? err.message : 'No pudimos leer tu export.');
    }
    if (aggregate.messagesHuman === 0) {
      throw new UserError(
        `Tu export no tiene mensajes de ${year}. Si acabas de pedirlo, revisa que sea de tu cuenta actual.`,
      );
    }
    post({ type: 'done', aggregate });
  } catch (err) {
    const message =
      err instanceof UserError
        ? err.message
        : err instanceof RangeError
          ? 'Tu export es demasiado grande para este navegador. Prueba en Chrome o en una compu con más memoria.'
          : 'Algo falló al procesar el archivo. Intenta de nuevo.';
    post({ type: 'error', message });
  }
};
