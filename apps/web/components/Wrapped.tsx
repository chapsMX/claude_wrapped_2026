'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { decodeAggregate, deriveStats, payloadFromHash, type Aggregate } from '@cwrapped/core';
import { processFile, type Progress } from '@/lib/processFile';
import { addPart, clearParts, combine, loadParts } from '@/lib/store';
import { SITE_HOST, YEAR } from '@/lib/site';
import { Landing } from './Landing';
import { Results } from './Results';

type Phase = 'boot' | 'landing' | 'processing' | 'results';

function ProgressView({ progress, fileName }: { progress: Progress | null; fileName: string }) {
  const parsing = progress?.phase === 'parse';
  const pct = Math.round((progress?.ratio ?? 0) * 100);
  return (
    <section className="panel progress" aria-live="polite">
      <span className="label">// procesando en tu navegador</span>
      <h2 className="h2" style={{ margin: 0 }}>
        {parsing ? 'Contando tus chats…' : `Abriendo ${fileName}…`}
      </h2>
      <div className={`bar${parsing ? ' indeterminate' : ''}`}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span className="label">{parsing ? 'Ya casi.' : `${pct}%`} Nada sale de tu compu.</span>
    </section>
  );
}

export function Wrapped() {
  const [phase, setPhase] = useState<Phase>('boot');
  const [parts, setParts] = useState<Aggregate[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [handle, setHandle] = useState('');

  // Start: stored parts from earlier visits + stats from the CLI in the URL fragment.
  // Also reacts to a new #d= on an already-open tab.
  useEffect(() => {
    const ingest = async () => {
      let current = loadParts();
      const payload = payloadFromHash(window.location.hash);
      if (payload) {
        // Drop the fragment right away so it isn't kept in history or shared by accident.
        history.replaceState(null, '', window.location.pathname + window.location.search);
        try {
          current = addPart(current, await decodeAggregate(payload));
          setError('');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'El enlace no es válido.');
        }
      }
      setParts(current);
      setPhase((p) => (p === 'processing' ? p : current.length ? 'results' : 'landing'));
    };
    void ingest();
    const onHash = () => {
      if (payloadFromHash(window.location.hash)) void ingest();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const aggregate = useMemo(() => combine(parts), [parts]);
  const stats = useMemo(() => (aggregate ? deriveStats(aggregate) : null), [aggregate]);

  const onFile = useCallback(
    async (file: File) => {
      const back: Phase = parts.length ? 'results' : 'landing';
      setError('');
      setFileName(file.name);
      setProgress(null);
      setPhase('processing');
      window.scrollTo({ top: 0 });
      try {
        const agg = await processFile(file, setProgress);
        setParts((p) => addPart(p, agg));
        setPhase('results');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No pudimos procesar el archivo.');
        setPhase(back);
      }
    },
    [parts.length],
  );

  const reset = () => {
    clearParts();
    setParts([]);
    setHandle('');
    setError('');
    setPhase('landing');
  };

  return (
    <main className="page">
      <header className="topbar">
        <span>CLAUDE WRAPPED // {YEAR}</span>
        <span>{SITE_HOST}</span>
      </header>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {phase === 'landing' && <Landing onFile={onFile} />}
      {phase === 'processing' && <ProgressView progress={progress} fileName={fileName} />}
      {phase === 'results' && stats && aggregate && (
        <Results stats={stats} aggregate={aggregate} handle={handle} onHandle={setHandle} onFile={onFile} />
      )}

      <footer className="footer">
        <span>Hecho en México · No afiliado a Anthropic · Tus chats nunca salen de tu compu.</span>
        {phase === 'results' && (
          <button className="linklike" onClick={reset}>
            Borrar mis números de este navegador
          </button>
        )}
      </footer>
    </main>
  );
}
