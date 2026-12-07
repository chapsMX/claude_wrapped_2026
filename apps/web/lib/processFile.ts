import type { Aggregate } from '@cwrapped/core';
import type { WorkerRequest, WorkerResponse } from './zip.worker';
import { YEAR } from './site';

export type Progress = { phase: 'unzip' | 'parse'; ratio: number };

export function userTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** Processes the export in a Web Worker so the page never freezes. */
export function processFile(file: File, onProgress: (p: Progress) => void): Promise<Aggregate> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./zip.worker.ts', import.meta.url), { type: 'module' });
    const done = () => worker.terminate();
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data;
      if (m.type === 'progress') onProgress({ phase: m.phase, ratio: m.ratio });
      else if (m.type === 'done') {
        done();
        resolve(m.aggregate);
      } else {
        done();
        reject(new Error(m.message));
      }
    };
    worker.onerror = () => {
      done();
      reject(new Error('No pudimos procesar el archivo en este navegador.'));
    };
    const req: WorkerRequest = { file, year: YEAR, timeZone: userTimeZone() };
    worker.postMessage(req);
  });
}
