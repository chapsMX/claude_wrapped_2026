'use client';
import { useEffect, useRef, useState } from 'react';
import type { Aggregate, WrappedStats } from '@cwrapped/core';
import { canCopyImage, copyPng, downloadPng } from '@/lib/exportImage';
import { cleanHandle, EDITION_SIZE, HANDLE_MAX } from '@/lib/site';
import { CARD_SIZE, StoryCard, XCard, type CardFormat } from './ShareCard';
import { PackBack, PackFront, PACK_SIZE } from './Packaging';
import { Scaled } from './Scaled';
import { Dropzone } from './Dropzone';
import { ClaudeAiSteps, ClaudeCodeSteps } from './Landing';
import type { Picked } from '@/lib/inputs';

export type OnOrder = (aggregate: Aggregate, handle: string) => void;

/** Checkout comes in step 6 (Shopify). Only aggregate counters will be sent, never chat text. */
export const onOrder: OnOrder = () => {};

type Props = {
  stats: WrappedStats;
  aggregate: Aggregate;
  handle: string;
  onHandle: (h: string) => void;
  onPick: (p: Picked[]) => void;
};

function CardSection({ stats, handle }: { stats: WrappedStats; handle: string }) {
  const [format, setFormat] = useState<CardFormat>('story');
  const [busy, setBusy] = useState<'download' | 'copy' | null>(null);
  const [note, setNote] = useState('');
  const [copyOk, setCopyOk] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const size = CARD_SIZE[format];
  const Card = format === 'story' ? StoryCard : XCard;

  useEffect(() => setCopyOk(canCopyImage()), []);

  async function run(kind: 'download' | 'copy') {
    const node = stage.current;
    if (!node || busy) return;
    setBusy(kind);
    setNote('');
    try {
      if (kind === 'download') {
        await downloadPng(node, size.width, size.height, `claude-wrapped-2026-${format === 'story' ? 'historia' : 'x'}.png`);
      } else {
        await copyPng(node, size.width, size.height);
        setNote('Imagen copiada. Pégala en tu post.');
      }
    } catch {
      setNote(kind === 'copy' ? 'Tu navegador no dejó copiar la imagen. Usa “Descargar PNG”.' : 'No se pudo generar la imagen. Intenta de nuevo.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <span className="label">// gratis</span>
      <h2 className="h2">Tu tarjeta</h2>
      <div className="card-row">
        <div className={format === 'story' ? 'story-frame' : undefined}>
          <Scaled width={size.width} height={size.height} className="shadow">
            <Card stats={stats} handle={handle} />
          </Scaled>
        </div>
        <div className="card-actions">
          <div className="seg" role="group" aria-label="Formato">
            <button aria-pressed={format === 'story'} onClick={() => setFormat('story')}>
              Historias 1080×1920
            </button>
            <button aria-pressed={format === 'x'} onClick={() => setFormat('x')}>
              X 1200×675
            </button>
          </div>
          <button className="btn" disabled={!!busy} onClick={() => void run('download')}>
            {busy === 'download' ? 'Generando…' : 'Descargar PNG'}
          </button>
          {copyOk && (
            <button className="btn ghost" disabled={!!busy} onClick={() => void run('copy')}>
              {busy === 'copy' ? 'Copiando…' : 'Copiar imagen'}
            </button>
          )}
          {note && <p>{note}</p>}
          <p>La tarjeta trae lo principal. Todo lo demás (gasto, energía, líneas de código, horarios, herramientas y 14 stats más) viene en el empaque.</p>
        </div>
      </div>
      <div className="stage" aria-hidden>
        <Card ref={stage} stats={stats} handle={handle} />
      </div>
    </section>
  );
}

export function Results({ stats, aggregate, handle, onHandle, onPick }: Props) {
  const hasAi = stats.sources.includes('claude-ai');
  const hasCode = stats.sources.includes('claude-code');

  return (
    <div className="results">
      <section>
        <div className="sources">
          <span>fuentes:</span>
          <span className={`chip${hasAi ? ' on' : ''}`}>claude.ai</span>
          <span className={`chip${hasCode ? ' on' : ''}`}>Claude Code</span>
        </div>
        <h2 className="h2" style={{ marginTop: 16 }}>
          Tu handle
        </h2>
        <label className="handle">
          <span>@</span>
          <input
            value={handle}
            maxLength={HANDLE_MAX}
            placeholder="tu_handle"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Tu handle"
            onChange={(e) => onHandle(cleanHandle(e.target.value))}
          />
        </label>
        <p className="label" style={{ margin: '6px 0 0' }}>
          Sale en tu tarjeta y en el empaque. Máximo {HANDLE_MAX} caracteres.
        </p>
      </section>

      <CardSection stats={stats} handle={handle} />

      <section>
        <span className="label">// edición física</span>
        <h2 className="h2">Tu figura, con todas tus stats</h2>
        <div className="pack-row">
          <figure>
            <Scaled width={PACK_SIZE.width} height={PACK_SIZE.height} className="shadow">
              <PackFront stats={stats} handle={handle} />
            </Scaled>
            <figcaption>frente</figcaption>
          </figure>
          <figure>
            <Scaled width={PACK_SIZE.width} height={PACK_SIZE.height} className="shadow">
              <PackBack stats={stats} handle={handle} />
            </Scaled>
            <figcaption>reverso</figcaption>
          </figure>
        </div>
        <div className="order" style={{ marginTop: 20 }}>
          <div>
            <h3>Figura impresa en 3D + empaque con tus stats</h3>
            <p>Solo envíos a México. Tu número de edición se asigna al pagar.</p>
          </div>
          <button className="btn cta" onClick={() => onOrder(aggregate, handle)}>
            Ordena tu figura · Edición limitada de {EDITION_SIZE}
          </button>
        </div>
      </section>

      {!(hasAi && hasCode) && (
        <section className="panel">
          <span className="label">// suma la otra fuente</span>
          {hasAi ? (
            <>
              <h2 className="h2">¿También programas con Claude Code?</h2>
              <p className="label" style={{ marginTop: 0 }}>
                Tu export de claude.ai no incluye las sesiones de la terminal: viven solo en tu compu. Suelta tu carpeta y se
                suman a lo que ya ves.
              </p>
              <ClaudeCodeSteps />
            </>
          ) : (
            <>
              <h2 className="h2">¿También usas claude.ai?</h2>
              <ClaudeAiSteps />
            </>
          )}
          <Dropzone onPick={onPick} compact />
        </section>
      )}
    </div>
  );
}
