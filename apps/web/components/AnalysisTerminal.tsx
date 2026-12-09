'use client';
/**
 * Terminal-style modal shown while the data is analyzed. Lines are staggered so
 * they can be read, but none is marked done before its real step happened, and
 * none with numbers is shown before deriveStats() finished. The numbers stay on
 * screen: nothing here is sent anywhere.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Source, WrappedStats } from '@cwrapped/core';
import type { RejectReason } from '@/lib/analytics';
import { CLI_FIRST_LINE, ERROR_LINES, LOADER_LINES, PHASE_ORDER, SPINNER, lineText, type LoaderPhase } from '@/lib/loaderMessages';
import { YEAR } from '@/lib/site';

export type TerminalError = { reason: RejectReason; detail?: string };

type Props = {
  source: Source;
  /** Stats came from the CLI link (#d=): different first line. */
  fromCli: boolean;
  /** Last step the worker reported. */
  reached: LoaderPhase;
  /** Share of the input read (0–1). */
  ratio: number;
  /** Set once deriveStats() is done (= the `derived` step). */
  stats: WrappedStats | null;
  error: TerminalError | null;
  /** Show the result. */
  onDone: () => void;
  /** The person skipped the animation (for analytics only). */
  onSkip: () => void;
  /** Close after an error and go back to the upload. */
  onRetry: () => void;
};

const GAP_MS = 1500;
const JITTER_MS = 250;
const TYPE_MS = 45;
const FINAL_PAUSE_MS = 2000;
const REDUCED_PAUSE_MS = 900;
const BAR_CELLS = 20;

const rank = (p: LoaderPhase) => PHASE_ORDER.indexOf(p);

/** `**strong**`, `` `code` `` and ✗ marks. */
type Seg = { kind: 'text' | 'strong' | 'code' | 'fail'; text: string };
function parseRich(s: string): Seg[] {
  const out: Seg[] = [];
  for (const part of s.split(/(\*\*[^*]+\*\*|`[^`]+`|✗)/)) {
    if (!part) continue;
    if (part === '✗') out.push({ kind: 'fail', text: part });
    else if (part.startsWith('**')) out.push({ kind: 'strong', text: part.slice(2, -2) });
    else if (part.startsWith('`')) out.push({ kind: 'code', text: part.slice(1, -1) });
    else out.push({ kind: 'text', text: part });
  }
  return out;
}

/** Renders rich text, cut to its first `limit` characters (for the typing effect). */
function Rich({ text, limit = Infinity }: { text: string; limit?: number }) {
  let left = limit;
  const nodes: ReactNode[] = [];
  parseRich(text).forEach((seg, i) => {
    if (left <= 0) return;
    const chars = Array.from(seg.text);
    const shown = chars.slice(0, left).join('');
    left -= chars.length;
    if (seg.kind === 'strong') nodes.push(<b key={i} className="term-strong">{shown}</b>);
    else if (seg.kind === 'code') nodes.push(<code key={i}>{shown}</code>);
    else if (seg.kind === 'fail') nodes.push(<span key={i} className="term-fail">{shown}</span>);
    else nodes.push(shown);
  });
  return <>{nodes}</>;
}

const plainLength = (s: string) => parseRich(s).reduce((n, seg) => n + Array.from(seg.text).length, 0);

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function AnalysisTerminal({ source, fromCli, reached, ratio, stats, error, onDone, onSkip, onRetry }: Props) {
  const reduced = usePrefersReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const retryBtn = useRef<HTMLButtonElement>(null);
  const lastAt = useRef(0);
  const callbacks = useRef({ onDone, onSkip, onRetry });
  useEffect(() => {
    callbacks.current = { onDone, onSkip, onRetry };
  });

  const lines = useMemo(() => {
    const base = LOADER_LINES[source];
    return fromCli ? [CLI_FIRST_LINE, ...base.slice(1)] : base;
  }, [source, fromCli]);
  // One variant per line, drawn once per run.
  const [picks] = useState(() => lines.map(() => Math.random()));

  const at: LoaderPhase = stats ? 'derived' : reached;
  const [shown, setShown] = useState(0);
  const [typed, setTyped] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [frame, setFrame] = useState(0);

  const last = lines.length - 1;
  const finalText = stats ? lineText(lines[last]!, picks[last]!, stats) : '';
  const finalLength = plainLength(finalText);
  const onFinal = shown > last;
  const typingDone = onFinal && typed >= finalLength;

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Next line: once its step happened and at least GAP_MS (± jitter) after the previous one.
  useEffect(() => {
    if (error || skipped || shown > last) return;
    const next = lines[shown]!;
    if (rank(at) < rank(next.phase)) return;
    const gap = shown === 0 || reduced ? 0 : GAP_MS - JITTER_MS + Math.random() * JITTER_MS * 2;
    const wait = Math.max(0, gap - (performance.now() - lastAt.current));
    const t = setTimeout(() => {
      lastAt.current = performance.now();
      setShown((n) => n + 1);
    }, wait);
    return () => clearTimeout(t);
  }, [shown, at, error, skipped, reduced, lines, last]);

  // The archetype, letter by letter; then a pause and the result.
  useEffect(() => {
    if (!onFinal || error || skipped) return;
    if (typed < finalLength) {
      if (reduced) {
        setTyped(finalLength);
        return;
      }
      const t = setTimeout(() => setTyped((n) => n + 1), TYPE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => callbacks.current.onDone(), reduced ? REDUCED_PAUSE_MS : FINAL_PAUSE_MS);
    return () => clearTimeout(t);
  }, [onFinal, typed, finalLength, error, skipped, reduced]);

  // Skipped before the result existed: show it as soon as it does.
  useEffect(() => {
    if (skipped && stats && !error) callbacks.current.onDone();
  }, [skipped, stats, error]);

  const spinning = !error && !reduced && !onFinal;
  useEffect(() => {
    if (!spinning) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % SPINNER.length), 80);
    return () => clearInterval(t);
  }, [spinning]);

  useEffect(() => {
    if (error) retryBtn.current?.focus();
  }, [error]);

  const skip = () => {
    if (error) return;
    callbacks.current.onSkip();
    if (stats) callbacks.current.onDone();
    else setSkipped(true);
  };

  // Progress: the larger of the real step and the queue, both only go up.
  const real = at === 'derived' ? 0.8 : at === 'aggregated' ? 0.7 : at === 'parsing' ? 0.55 : 0.5 * Math.min(1, ratio);
  const queue = onFinal ? 0.9 + 0.1 * (finalLength ? Math.min(1, typed / finalLength) : 1) : (shown / lines.length) * 0.9;
  const pct = Math.round(Math.max(real, queue) * 100);
  const filled = Math.round((pct / 100) * BAR_CELLS);

  // On an error with nothing shown yet, the first line still shows (marked ✗).
  const visible = Math.min(error ? Math.max(shown, 1) : shown, last);
  const label = source === 'claude-ai' ? 'claude.ai' : 'claude code';

  return (
    <dialog
      ref={dialog}
      className="term-modal"
      aria-labelledby="term-title"
      onCancel={(e) => {
        e.preventDefault();
        if (error) callbacks.current.onRetry();
        else skip();
      }}
    >
      <div className="term-bar-top">
        <span className="term-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span id="term-title" className="term-title">
          wrapped — {label}
        </span>
      </div>

      <div className="term-body">
        <p className="term-line">
          <span className="term-accent">$</span> wrapped --year {YEAR}
        </p>
        <div aria-live="polite">
          {lines.slice(0, visible).map((line, i) => {
            const active = i === visible - 1 && !onFinal;
            const mark = active ? (error ? '✗' : reduced ? '' : SPINNER[frame]) : '✓';
            return (
              <p key={i} className="term-line">
                <span className="term-accent">›</span> <Rich text={lineText(line, picks[i]!, stats)} />{' '}
                {mark && (
                  <span className={mark === '✗' ? 'term-fail' : 'term-accent'} aria-hidden={active && !error ? true : undefined}>
                    {mark}
                  </span>
                )}
              </p>
            );
          })}
          {onFinal && stats && (
            <>
              <p className="term-line">
                <span className="term-accent">›</span>{' '}
                <span aria-hidden="true">
                  <Rich text={finalText} limit={typed} />
                  {!typingDone && <span className="term-caret">▌</span>}
                </span>
                {typingDone && (
                  <span className="sr-only">
                    Eres… {stats.archetype.name}
                  </span>
                )}
              </p>
              {typingDone && <p className="term-line term-dim term-desc">{stats.archetype.description}</p>}
            </>
          )}
          {error && (
            <>
              <p className="term-line term-error">
                <span className="term-accent">›</span> <Rich text={ERROR_LINES[error.reason]} />
              </p>
              {error.detail && <p className="term-line term-dim term-desc">{error.detail}</p>}
            </>
          )}
        </div>
      </div>

      <div className="term-foot">
        <span className="term-progress" aria-label={`${pct}%`} role="img">
          <span className="term-accent">{'█'.repeat(filled)}</span>
          <span className="term-track">{'█'.repeat(BAR_CELLS - filled)}</span>
          <span className="term-pct">{pct}%</span>
        </span>
        {error ? (
          <button ref={retryBtn} className="btn small" onClick={() => callbacks.current.onRetry()}>
            Intentar de nuevo
          </button>
        ) : (
          <button className="term-skip" onClick={skip} disabled={skipped}>
            {skipped ? 'Ya casi…' : 'Saltar'}
          </button>
        )}
      </div>
    </dialog>
  );
}
