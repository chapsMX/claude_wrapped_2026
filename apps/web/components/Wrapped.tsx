'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { decodeAggregate, deriveStats, payloadFromHash, type Aggregate, type Source, type WrappedStats } from '@cwrapped/core';
import { ProcessError, processInputs } from '@/lib/processFile';
import type { LoaderPhase } from '@/lib/loaderMessages';
import { sourceParam, track, trackOncePerSession } from '@/lib/analytics';
import { stashCurrentHash, takeCliHash } from '@/lib/cliHash';
import { sortInputs, type ExportLink, type Picked } from '@/lib/inputs';
import { clearWrapped, loadWrapped, saveWrapped } from '@/lib/store';
import { clearPurchases } from '@/lib/purchase';
import { LegalLinks } from './LegalLinks';
import { SITE_HOST, YEAR } from '@/lib/site';
import { SOURCES } from '@/lib/sources';
import { Faq, Hero, SourcePanel, Tabs } from './Landing';
import { Results } from './Results';
import { ClaudeMark } from './ClaudeMark';
import { AnalysisTerminal, type TerminalError } from './AnalysisTerminal';
import type { Edition } from '@/lib/shopify';

type Phase = 'boot' | 'landing' | 'processing' | 'results';

/** State of the analysis terminal while it is open. */
type Loader = {
  /** Bumped on each run so the terminal starts over. */
  run: number;
  fromCli: boolean;
  reached: LoaderPhase;
  ratio: number;
  stats: WrappedStats | null;
  error: TerminalError | null;
  /** Where "Intentar de nuevo" goes. */
  back: Phase;
};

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
        <span className="label">// último paso</span>
        <h2 className="h2">Ahora baja tu conversations-000.zip</h2>
        <p className="lead">
          Ese .json solo trae los enlaces a tu export. Da clic abajo: se abre claude.ai con tu sesión y se descarga el
          ZIP con tus conversaciones. Suéltalo aquí. Por seguridad tu navegador no nos deja bajarlo por ti, y así tus
          chats nunca pasan por nosotros. Los enlaces vencen en 24 horas y a veces solo sirven una vez.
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

/** One Wrapped: claude.ai or Claude Code. The two are never added together. */
export function Wrapped({ source, edition }: { source: Source; edition: Edition | null }) {
  const info = SOURCES[source];
  const [phase, setPhase] = useState<Phase>('boot');
  const [aggregate, setAggregate] = useState<Aggregate | null>(null);
  const [loader, setLoader] = useState<Loader | null>(null);
  const [error, setError] = useState('');
  const [links, setLinks] = useState<ExportLink[]>([]);
  const [handle, setHandle] = useState('');
  const sp = sourceParam(source);

  // Start: this source's stored stats + stats from the CLI in the URL fragment.
  // Also reacts to a new #d= on an already-open tab.
  useEffect(() => {
    const ingest = async () => {
      let current = loadWrapped(source);
      const payload = payloadFromHash(takeCliHash());
      let opened = false;
      if (payload) {
        try {
          const agg = await decodeAggregate(payload);
          const from = agg.sources.length === 1 ? agg.sources[0] : undefined;
          if (!from) throw new Error('Ese enlace mezcla claude.ai y Claude Code. Genera uno nuevo.');
          if (from !== source) {
            // A link for the other Wrapped: open it in its own tab, fragment included.
            window.location.replace(`${SOURCES[from].path}#d=${payload}`);
            return;
          }
          saveWrapped(agg);
          current = agg;
          setError('');
          // Already computed by the CLI: the terminal plays with the stats ready.
          setLoader({ run: Date.now(), fromCli: true, reached: 'aggregated', ratio: 1, stats: deriveStats(agg), error: null, back: 'results' });
          track('cli_payload_loaded', { source: sourceParam(source) });
          track('wrapped_generated', { source: sourceParam(source), entry: 'cli' });
        } catch (err) {
          setError('');
          setLoader({
            run: Date.now(),
            fromCli: true,
            reached: 'reading',
            ratio: 0,
            stats: null,
            error: { reason: 'invalid_payload', detail: err instanceof Error ? err.message : 'El enlace no es válido.' },
            back: current ? 'results' : 'landing',
          });
          track('data_rejected', { source: sourceParam(source), reason: 'invalid_payload' });
        }
        opened = true;
        // Drop the fragment so it isn't kept in history or shared by accident.
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      setAggregate(current);
      setPhase((p) => (opened || p === 'processing' ? 'processing' : current ? 'results' : 'landing'));
    };
    void ingest();
    const onHash = () => {
      if (stashCurrentHash()) void ingest();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [source]);

  const stats = useMemo(() => (aggregate ? deriveStats(aggregate) : null), [aggregate]);

  const onPick = useCallback(
    async (picked: Picked[]) => {
      setError('');
      const sorted = await sortInputs(picked);
      const files = source === 'claude-ai' ? sorted.claudeAi : sorted.claudeCode;

      if (!files.length) {
        if (source === 'claude-ai' && sorted.links.length) {
          setLinks(sorted.links);
          return;
        }
        const otherSource = source === 'claude-ai' ? sorted.claudeCode.length || sorted.otherExportZips.length : sorted.claudeAi.length || sorted.links.length;
        track('data_rejected', { source: sp, reason: otherSource || source === 'claude-ai' ? 'wrong_file' : 'no_logs_found' });
        setError(
          source === 'claude-ai'
            ? sorted.claudeCode.length
              ? 'Eso son sesiones de Claude Code. Tienen su propio Wrapped: cámbiate al tab Claude Code.'
              : sorted.otherExportZips.length
                ? `Ese archivo (${sorted.otherExportZips[0]}) no trae tus chats. Del export, el que sirve es conversations-000.zip.`
                : 'No encontramos tu export. Suelta el .json del correo “Your data is ready for download” o tu conversations-000.zip.'
            : sorted.claudeAi.length || sorted.links.length
              ? 'Ese es tu export de claude.ai. Tiene su propio Wrapped: cámbiate al tab claude.ai.'
              : 'No encontramos sesiones de Claude Code. Elige tu carpeta .claude (o su carpeta projects).',
        );
        return;
      }

      const back: Phase = aggregate ? 'results' : 'landing';
      setLinks([]);
      setLoader({ run: Date.now(), fromCli: false, reached: 'reading', ratio: 0, stats: null, error: null, back });
      setPhase('processing');
      window.scrollTo({ top: 0 });
      try {
        const agg = await processInputs(source, files, (ev) =>
          setLoader((l) => (l ? ('phase' in ev ? { ...l, reached: ev.phase } : { ...l, ratio: ev.ratio }) : l)),
        );
        saveWrapped(agg);
        setAggregate(agg);
        // The result shows when the terminal finishes (or is skipped).
        setLoader((l) => (l ? { ...l, reached: 'aggregated', stats: deriveStats(agg) } : l));
        track('wrapped_generated', { source: sp, entry: source === 'claude-ai' ? 'zip' : 'folder' });
      } catch (err) {
        const reason = err instanceof ProcessError ? err.reason : 'parse_error';
        const detail = err instanceof Error ? err.message : undefined;
        setLoader((l) => (l ? { ...l, error: { reason, detail } } : l));
        track('data_rejected', { source: sp, reason });
      }
    },
    [source, sp, aggregate],
  );

  const onHandle = (h: string) => {
    setHandle(h);
    // Only that a handle was typed, once per session; never its value.
    if (h) trackOncePerSession(`handle:${source}`, 'handle_entered', { source: sp });
  };

  const closeLoader = (next: Phase) => {
    setLoader(null);
    setPhase(next);
  };

  const reset = () => {
    clearWrapped(source);
    clearPurchases(source);
    setAggregate(null);
    setHandle('');
    setError('');
    setPhase('landing');
  };

  return (
    <main className={`page${phase === 'results' ? ' compact' : ''}`}>
      <header className="topbar">
        <span className="brand">
          <ClaudeMark className="topbar-mark" />
          CLAUDE WRAPPED // {YEAR}
        </span>
        <span>{SITE_HOST}</span>
      </header>

      {phase !== 'results' && <Hero source={source} />}
      <Tabs current={source} />

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {links.length > 0 && phase !== 'processing' && <ExportLinks links={links} onClose={() => setLinks([])} />}

      {phase === 'landing' && <SourcePanel source={source} onPick={onPick} onError={setError} />}
      {phase === 'processing' && loader && (
        <AnalysisTerminal
          key={loader.run}
          source={source}
          fromCli={loader.fromCli}
          reached={loader.reached}
          ratio={loader.ratio}
          stats={loader.stats}
          error={loader.error}
          onDone={() => closeLoader('results')}
          onSkip={() => track('loader_skipped', { source: sp })}
          onRetry={() => closeLoader(loader.back)}
        />
      )}
      {phase === 'results' && stats && aggregate && (
        <Results stats={stats} aggregate={aggregate} handle={handle} onHandle={onHandle} edition={edition} />
      )}
      {phase !== 'results' && <Faq />}

      <footer className="footer">
        <span>Hecho en México · No afiliado a Anthropic · Tus datos nunca salen de tu compu.</span>
        <span className="footer-right">
          <LegalLinks />
          {phase === 'results' && (
            <button className="linklike" onClick={reset}>
              Borrar mis números de {info.label} de este navegador
            </button>
          )}
        </span>
      </footer>
    </main>
  );
}
