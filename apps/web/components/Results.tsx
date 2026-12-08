'use client';
import { useEffect, useRef, useState } from 'react';
import type { Aggregate, WrappedStats } from '@cwrapped/core';
import { canCopyImage, copyPng, downloadPng } from '@/lib/exportImage';
import { cleanHandle, EDITION_SIZE, EDITION_SOLD, HANDLE_MAX } from '@/lib/site';
import { CARD_SIZE, StoryCard, XCard, type CardFormat } from './ShareCard';
import { PackBack, PackFront, PACK_SIZE } from './Packaging';
import { Scaled } from './Scaled';
import { SOURCES } from '@/lib/sources';

export type OnOrder = (aggregate: Aggregate, handle: string) => void;

/** Checkout comes in step 6 (Shopify). Only aggregate counters will be sent, never chat text. */
export const onOrder: OnOrder = () => {};

type Props = {
  stats: WrappedStats;
  aggregate: Aggregate;
  handle: string;
  onHandle: (h: string) => void;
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
        await downloadPng(node, size.width, size.height, `claude-wrapped-2026-${stats.source}-${format === 'story' ? 'historia' : 'x'}.png`);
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
    <section className="share-extra">
      <span className="label">// extra · gratis</span>
      <h2 className="h3">Comparte tu tarjeta</h2>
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
          <button className="btn ghost" disabled={!!busy} onClick={() => void run('download')}>
            {busy === 'download' ? 'Generando…' : 'Descargar PNG'}
          </button>
          {copyOk && (
            <button className="btn ghost" disabled={!!busy} onClick={() => void run('copy')}>
              {busy === 'copy' ? 'Copiando…' : 'Copiar imagen'}
            </button>
          )}
          {note && <p>{note}</p>}
          <p>La tarjeta trae lo principal. Todo lo demás (gasto, energía, líneas de código, horarios, herramientas y 14 stats más) viene en el empaque de tu figura.</p>
        </div>
      </div>
      <div className="stage" aria-hidden>
        <Card ref={stage} stats={stats} handle={handle} />
      </div>
    </section>
  );
}

type Side = 'front' | 'back';

function OrderPanel({ stats, aggregate, handle, onHandle }: Props) {
  const info = SOURCES[stats.source];
  const left = Math.max(0, EDITION_SIZE - EDITION_SOLD[stats.source]);
  return (
    <aside className="order-panel">
      <div className="stock">
        <span className="tag">EDICIÓN LIMITADA</span>
        <span>
          <b>{left}</b> de {EDITION_SIZE} disponibles
        </span>
      </div>
      <h3>Figura + empaque con tus stats de {info.label}</h3>
      <ul className="order-list">
        <li>Figura de 60 × 40 mm</li>
        <li>Empaque con tus números del año: frente y reverso como los ves aquí</li>
        <li>Tiraje de {info.label}: {EDITION_SIZE} piezas numeradas; tu número se asigna al pagar</li>
        <li>Envíos solo a México</li>
      </ul>
      <label className="order-handle">
        <span className="label">Tu nombre en el empaque y la tarjeta</span>
        <span className="handle">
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
        </span>
      </label>
      <button className="btn cta" onClick={() => onOrder(aggregate, handle)}>
        Ordena tu figura
      </button>
      <p className="label" style={{ margin: 0 }}>
        Solo mandamos tus números ya contados para imprimir el empaque, nunca tus chats.
      </p>
    </aside>
  );
}

export function Results(props: Props) {
  const { stats, handle } = props;
  const info = SOURCES[stats.source];
  const [side, setSide] = useState<Side>('front');

  return (
    <div className="results">
      <section>
        <h2 className="h2 figure-head">Tu año en {info.label} con una figura física y todas tus estadísticas personalizadas.</h2>
        <div className="figure-row">
          <div className="seg pack-side" role="tablist" aria-label="Lado del empaque">
              <button role="tab" aria-selected={side === 'front'} aria-pressed={side === 'front'} onClick={() => setSide('front')}>
                Frente
              </button>
              <button role="tab" aria-selected={side === 'back'} aria-pressed={side === 'back'} onClick={() => setSide('back')}>
                Reverso
              </button>
          </div>
          <div className="pack-viewer">
            <Scaled width={PACK_SIZE.width} height={PACK_SIZE.height} className="shadow">
              {side === 'front' ? <PackFront stats={stats} handle={handle} /> : <PackBack stats={stats} handle={handle} />}
            </Scaled>
          </div>
          <OrderPanel {...props} />
        </div>
      </section>

      <CardSection stats={stats} handle={handle} />
    </div>
  );
}
