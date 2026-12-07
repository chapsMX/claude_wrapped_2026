import type { Aggregate } from '@cwrapped/core';
import type { WorkerRequest, WorkerResponse } from './zip.worker';
import { YEAR } from './site';

export type Progress = { phase: 'unzip' | 'parse' | 'code'; ratio: number };
export type Processed = { parts: Aggregate[]; warnings: string[] };

export function userTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** Processes claude.ai and Claude Code files in a Web Worker so the page never freezes. */
export function processInputs(claudeAi: File[], claudeCode: File[], onProgress: (p: Progress) => void): Promise<Processed> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./zip.worker.ts', import.meta.url), { type: 'module' });
    const done = () => worker.terminate();
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data;
      if (m.type === 'progress') onProgress({ phase: m.phase, ratio: m.ratio });
      else if (m.type === 'done') {
        done();
        resolve({ parts: [m.claudeAi, m.claudeCode].filter((a): a is Aggregate => !!a), warnings: m.warnings });
      } else {
        done();
        reject(new Error(m.message));
      }
    };
    worker.onerror = () => {
      done();
      reject(new Error('No pudimos procesar tus archivos en este navegador.'));
    };
    const req: WorkerRequest = { claudeAi, claudeCode, year: YEAR, timeZone: userTimeZone() };
    worker.postMessage(req);
  });
}
