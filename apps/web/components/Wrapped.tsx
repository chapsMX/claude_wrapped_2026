'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { decodeAggregate, deriveStats, payloadFromHash, type Aggregate } from '@cwrapped/core';
import { processInputs, type Progress } from '@/lib/processFile';
import { sortInputs, type ExportLink, type Picked } from '@/lib/inputs';
import { addPart, clearParts, combine, loadParts } from '@/lib/store';
import { SITE_HOST, YEAR } from '@/lib/site';
import { Landing } from './Landing';
import { Results } from './Results';

type Phase = 'boot' | 'landing' | 'processing' | 'results';

function ProgressView({ progress, what }: { progress: Progress | null; what: string }) {
  const parsing = progress?.phase === 'parse';
  const pct = Math.round((progress?.ratio ?? 0) * 100);
  const title = parsing ? 'Contando tus chats…' : progress?.phase === 'code' ? 'Leyendo tus sesiones de Claude Code…' : `Abriendo ${what}…`;
  return (
    <section className="panel progress" aria-live="polite">
      <span className="label">// procesando en tu navegador</span>
      <h2 className="h2" style={{ margin: 0 }}>
        {title}
      </h2>
      <div className={`bar${parsing ? ' indeterminate' : ''}`}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span className="label">{parsing ? 'Ya casi.' : `${pct}%`} Nada sale de tu compu.</span>
    </section>
  );
}

/** Shown after dropping the export email's JSON: one direct link per conversations file. */
function ExportLinks({ links, onClose }: { links: ExportLink[]; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  // The drop zone sits lower on the page: bring this panel into view.
  useEffect(() => {
    void ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [links]);
  return (
    <section ref={ref} className="manifest" aria-live="polite">
      <div>
        <span className="label">// ese es el índice del correo</span>
        <h2 className="h2">Ahora baja tu conversations-000.zip</h2>
        <p className="lead">
          El JSON solo trae enlaces. Da clic abajo: se abre claude.ai con tu sesión y se descarga el archivo. Luego
          suéltalo aquí. Los enlaces vencen en 24 horas y a veces solo sirven una vez.
        </p>
      </div>
      <div className="manifest-links">
        {links.map((l) => (
          <a key={l.url} className="btn" href={l.url} target="_blank" rel="noopener noreferrer">
            Descargar {l.filename}
          </a>
        ))}
        <button className="linkbtn" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </section>
  );
}

function describe(ai: number, code: number): string {
  const bits: string[] = [];
  if (ai) bits.push(ai === 1 ? 'tu export de claude.ai' : `${ai} partes de tu export`);
  if (code) bits.push(`${code} ${code === 1 ? 'sesión' : 'sesiones'} de Claude Code`);
  return bits.join(' y ');
}

export function Wrapped() {
  const [phase, setPhase] = useState<Phase>('boot');
  const [parts, setParts] = useState<Aggregate[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [what, setWhat] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [links, setLinks] = useState<ExportLink[]>([]);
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

  const onPick = useCallback(
    async (picked: Picked[]) => {
      setError('');
      setNotice('');
      const sorted = await sortInputs(picked);
      if (sorted.links.length) setLinks(sorted.links);

      if (!sorted.claudeAi.length && !sorted.claudeCode.length) {
        if (sorted.links.length) return;
        setError(
          sorted.otherExportZips.length
            ? `Ese archivo (${sorted.otherExportZips[0]}) no trae tus chats. Del export de Claude, el que sirve es conversations-000.zip.`
            : 'No encontramos nada que podamos leer. Sube conversations-000.zip, el JSON del correo o tu carpeta de Claude Code (.claude/projects).',
        );
        return;
      }

      const back: Phase = parts.length ? 'results' : 'landing';
      setLinks([]);
      setWhat(describe(sorted.claudeAi.length, sorted.claudeCode.length));
      setProgress(null);
      setPhase('processing');
      window.scrollTo({ top: 0 });
      try {
        const { parts: fresh, warnings } = await processInputs(sorted.claudeAi, sorted.claudeCode, setProgress);
        setParts((p) => fresh.reduce((acc, agg) => addPart(acc, agg), p));
        if (warnings.length) setNotice(warnings.join(' '));
        setPhase('results');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No pudimos procesar tus archivos.');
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
    setNotice('');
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
      {notice && <div className="notice">{notice}</div>}
      {links.length > 0 && phase !== 'processing' && <ExportLinks links={links} onClose={() => setLinks([])} />}

      {phase === 'landing' && <Landing onPick={onPick} />}
      {phase === 'processing' && <ProgressView progress={progress} what={what} />}
      {phase === 'results' && stats && aggregate && (
        <Results stats={stats} aggregate={aggregate} handle={handle} onHandle={setHandle} onPick={onPick} />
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
