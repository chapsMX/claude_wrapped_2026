'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Aggregate, WrappedStats } from '@cwrapped/core';
import { canCopyImage, copyPng, downloadPng, render } from '@/lib/exportImage';
import { canShareImage, networkUrl, shareText, shareUrl, type Network } from '@/lib/share';
import { cleanHandle, EDITION_SIZE, HANDLE_MAX, padEdition, YEAR } from '@/lib/site';
import { startCheckout } from '@/lib/checkout';
import { fetchPurchase, markPaid, newPurchaseRef, paidPurchase, pendingPurchases, rememberCheckout, type PurchaseEntry } from '@/lib/purchase';
import type { Edition } from '@/lib/shopify';
import { sourceParam, track } from '@/lib/analytics';
import { CARD_SIZE, StoryCard, XCard, type CardFormat } from './ShareCard';
import { PackBack, PackFront, PACK_SIZE } from './Packaging';
import { Scaled } from './Scaled';
import { ProductGallery } from './ProductGallery';
import { SOURCES } from '@/lib/sources';

const fmtMxn = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Props = {
  stats: WrappedStats;
  aggregate: Aggregate;
  handle: string;
  onHandle: (h: string) => void;
  edition: Edition | null;
};

const NETWORKS: [Network, string][] = [
  ['x', 'X'],
  ['facebook', 'Facebook'],
  ['linkedin', 'LinkedIn'],
  ['whatsapp', 'WhatsApp'],
];

/** Share card state, shared by the actions (next to the order panel) and the preview below. */
function useCardShare(stats: WrappedStats, handle: string) {
  const [format, setFormat] = useState<CardFormat>('x');
  const [busy, setBusy] = useState<'download' | 'copy' | null>(null);
  const [note, setNote] = useState('');
  const [copyOk, setCopyOk] = useState(false);
  const [touch, setTouch] = useState(false);
  const [nativeOk, setNativeOk] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const xStage = useRef<HTMLDivElement>(null);
  const xPng = useRef<Blob | null>(null);
  const size = CARD_SIZE[format];
  const Card = format === 'story' ? StoryCard : XCard;

  useEffect(() => {
    setCopyOk(canCopyImage());
    setTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // The X image is rendered ahead of time, so the click can attach or copy it without
  // waiting (browsers only allow sharing, copying and new tabs right on the click).
  useEffect(() => {
    xPng.current = null;
    let live = true;
    const t = setTimeout(async () => {
      const node = xStage.current;
      if (!node) return;
      try {
        const blob = await render(node, CARD_SIZE.x.width, CARD_SIZE.x.height);
        if (!live) return;
        xPng.current = blob;
        setNativeOk(canShareImage(new File([blob], 'card.png', { type: 'image/png' })));
      } catch {
        /* the click renders it then */
      }
    }, 800);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [stats, handle]);

  const pick = (f: CardFormat) => {
    if (f === format) return;
    setFormat(f);
    track('card_format_selected', { source: sourceParam(stats.source), format: f });
  };

  async function run(kind: 'download' | 'copy') {
    const node = stage.current;
    if (!node || busy) return;
    setBusy(kind);
    setNote('');
    try {
      if (kind === 'download') {
        await downloadPng(node, size.width, size.height, `claude-wrapped-2026-${stats.source}-${format === 'story' ? 'historia' : 'x'}.png`);
        track('card_downloaded', { source: sourceParam(stats.source), format });
      } else {
        await copyPng(node, size.width, size.height);
        track('card_copied', { source: sourceParam(stats.source), format });
        setNote('Imagen copiada. Pégala en tu post.');
      }
    } catch {
      setNote(kind === 'copy' ? 'Tu navegador no dejó copiar la imagen. Usa “Descargar PNG”.' : 'No se pudo generar la imagen. Intenta de nuevo.');
    } finally {
      setBusy(null);
    }
  }

  /** Phone share sheet: the card attached, plus the text and link; the person picks the app. */
  function shareNative() {
    const blob = xPng.current;
    if (!blob) return;
    const file = new File([blob], `claude-wrapped-2026-${stats.source}.png`, { type: 'image/png' });
    setNote('');
    navigator
      .share({ files: [file], text: `${shareText(stats)} ${shareUrl(stats, 'native')}` })
      .then(() => track('card_shared', { source: sourceParam(stats.source), network: 'native' }))
      .catch(() => {
        /* closed the sheet */
      });
  }

  /** The link opens the network (new tab). On desktop X also gets the card copied, to paste in the post. */
  function shareLink(network: Network) {
    track('card_shared', { source: sourceParam(stats.source), network });
    setNote('');
    if (network !== 'x' || touch || !canCopyImage()) return;
    const png = xPng.current ?? render(xStage.current!, CARD_SIZE.x.width, CARD_SIZE.x.height);
    navigator.clipboard
      .write([new ClipboardItem({ 'image/png': png })])
      .then(() => setNote('Tu tarjeta quedó copiada: pégala en el post de X.'))
      .catch(() => setNote('No se pudo copiar la imagen. Descárgala y adjúntala en tu post.'));
  }

  return { stats, handle, format, pick, busy, run, note, copyOk, touch, nativeOk, shareNative, shareLink, stage, xStage, size, Card };
}

type CardShare = ReturnType<typeof useCardShare>;

/** The order panel's handle field; the share box links to it (one handle for pack and card). */
const HANDLE_INPUT_ID = 'wrapped-handle';

function ShareBox({ share }: { share: CardShare }) {
  const { stats, handle, format, pick, busy, run, note, copyOk, touch, nativeOk, shareNative, shareLink } = share;
  return (
    <section className="share-box" aria-label="Comparte tu tarjeta">
      <div className="share-head">
        <h3>Comparte tu tarjeta</h3>
        <span className="label">gratis</span>
      </div>
      {!handle && (
        <p className="share-hint">
          Pon tu handle en{' '}
          <a
            href={`#${HANDLE_INPUT_ID}`}
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById(HANDLE_INPUT_ID) as HTMLInputElement | null;
              el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              el?.focus({ preventScroll: true });
            }}
          >
            Nombre en el empaque
          </a>{' '}
          y sale en tu tarjeta.
        </p>
      )}
      <div className="seg" role="group" aria-label="Formato">
        <button aria-pressed={format === 'x'} onClick={() => pick('x')}>
          X 1200×675
        </button>
        <button aria-pressed={format === 'story'} onClick={() => pick('story')}>
          Historias 1080×1920
        </button>
      </div>
      {nativeOk && (
        <button className="btn" onClick={shareNative}>
          Compartir con imagen
        </button>
      )}
      <div className="share-links" aria-label="Compartir en">
        {NETWORKS.map(([id, name]) => (
          <a key={id} className="btn ghost" href={networkUrl(stats, id)} target="_blank" rel="noopener noreferrer" onClick={() => shareLink(id)}>
            {name}
          </a>
        ))}
        <button className="btn ghost" disabled={!!busy} onClick={() => void run('download')}>
          {busy === 'download' ? 'Generando…' : 'Descargar'}
        </button>
        {copyOk && (
          <button className="btn ghost" disabled={!!busy} onClick={() => void run('copy')}>
            {busy === 'copy' ? 'Copiando…' : 'Copiar imagen'}
          </button>
        )}
      </div>
      {note ? <p>{note}</p> : !touch && <p>En X, la tarjeta se copia sola: pégala con ⌘V / Ctrl+V.</p>}
    </section>
  );
}

function CardPreview({ share }: { share: CardShare }) {
  const { stats, handle, format, stage, xStage, size, Card } = share;
  return (
    <section className="share-extra">
      <span className="label">// tu tarjeta para compartir</span>
      <div className={format === 'story' ? 'story-frame' : 'x-frame'}>
        <Scaled width={size.width} height={size.height} className="shadow">
          <Card stats={stats} handle={handle} />
        </Scaled>
      </div>
      <p className="label share-foot">
        La tarjeta trae lo principal. Horarios, herramientas, estimados de costo y energía y 14 stats más vienen en el empaque de tu figura.
      </p>
      <div className="stage" aria-hidden>
        <Card ref={stage} stats={stats} handle={handle} />
        <XCard ref={xStage} stats={stats} handle={handle} />
      </div>
    </section>
  );
}

type Side = 'front' | 'back';

/**
 * The paid purchase of this Wrapped started in this browser, if any. Checks the pending
 * ones on load and whenever the tab comes back (e.g. from Shopify's thank-you page);
 * right after a checkout it keeps asking for a few minutes, since the paid-order
 * webhook can take a moment.
 */
function usePurchase(source: WrappedStats['source']): PurchaseEntry | null {
  const [paid, setPaid] = useState<PurchaseEntry | null>(null);
  useEffect(() => {
    const known = paidPurchase(source);
    if (known) {
      setPaid(known);
      return;
    }
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const check = async () => {
      clearTimeout(timer);
      const pending = pendingPurchases(source);
      for (const e of pending) {
        const pieces = await fetchPurchase(e.ref);
        if (stopped) return;
        if (pieces) {
          setPaid(markPaid(source, e.ref, pieces));
          return;
        }
      }
      const recent = pending.some((e) => Date.now() - e.at < 2 * 3600 * 1000);
      if (recent && tries++ < 60) timer = setTimeout(() => void check(), 5000);
    };
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      tries = 0;
      void check();
    };
    void check();
    document.addEventListener('visibilitychange', again);
    window.addEventListener('pageshow', again);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('pageshow', again);
    };
  }, [source]);
  return paid;
}

function Thanks({ purchase, source, onAnother }: { purchase: PurchaseEntry; source: WrappedStats['source']; onAnother: () => void }) {
  const numbers = (purchase.pieces ?? []).filter((p) => p.source === source).map((p) => `${padEdition(p.edition)}/${EDITION_SIZE}`);
  return (
    <div className="thanks" role="status">
      <h3>¡Gracias por tu compra!</h3>
      <p>
        {numbers.length > 1 ? 'Tus piezas son la ' : 'Tu pieza es la '}
        {numbers.map((n, i) => (
          <span key={n}>
            {i > 0 && (i === numbers.length - 1 ? ' y la ' : ', ')}
            <b>{n}</b>
          </span>
        ))}{' '}
        de la edición de {SOURCES[source].label}.
      </p>
      <p className="thanks-small">Ya te llegó la confirmación por correo, y ahí mismo te avisamos cuando salga tu figura.</p>
      <button type="button" className="link-btn" onClick={onAnother}>
        Pedir otra figura
      </button>
    </div>
  );
}

function OrderPanel({ stats, aggregate, handle, onHandle, edition }: Props) {
  const info = SOURCES[stats.source];
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const soldOut = edition ? !edition.forSale : false;
  const purchase = usePurchase(stats.source);
  const [another, setAnother] = useState(false);

  // Back from a paid checkout: the card gets the handle printed on the pack.
  useEffect(() => {
    if (purchase?.handle && !handle) onHandle(purchase.handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase]);

  async function order() {
    if (busy || soldOut) return;
    if (!handle) {
      setNote('Escribe tu nombre para el empaque.');
      input.current?.focus();
      return;
    }
    setBusy(true);
    setNote('');
    if (edition) {
      track('begin_checkout', {
        currency: 'MXN',
        value: edition.price,
        items: [
          {
            item_id: stats.source === 'claude-ai' ? 'cai' : 'cc',
            item_name: `${info.title} Wrapped ${YEAR}`,
            price: edition.price,
            quantity: 1,
          },
        ],
      });
    }
    try {
      const ref = newPurchaseRef();
      const checkoutUrl = await startCheckout(stats.source, handle, aggregate, ref);
      rememberCheckout(stats.source, ref, handle);
      window.location.assign(checkoutUrl);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No pudimos abrir la tienda. Intenta de nuevo.');
      setBusy(false);
    }
  }

  return (
    <aside className="order-panel">
      <div className="stock">
        <span className="tag">EDICIÓN LIMITADA</span>
        <span>
          {edition?.available != null ? (
            <>
              <b>{edition.available}</b> de {EDITION_SIZE} disponibles
            </>
          ) : (
            <>{EDITION_SIZE} piezas numeradas</>
          )}
        </span>
      </div>
      {purchase && !another ? (
        <Thanks purchase={purchase} source={stats.source} onAnother={() => setAnother(true)} />
      ) : (
        <>
          <h3 className="order-title">Figura con tus estadísticas</h3>
          {edition && (
            <p className="price">
              {fmtMxn(edition.price)} <span className="price-ship">+ Envío</span>
            </p>
          )}
          <p className="order-specs">Envío exclusivo a México</p>
          <ProductGallery source={stats.source} />
          <label className="order-handle">
            <span className="handle">
              <span>@</span>
              <input
                ref={input}
                id={HANDLE_INPUT_ID}
                value={handle}
                maxLength={HANDLE_MAX}
                placeholder="tu_handle (Nombre en empaque)"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Nombre en el empaque (tu handle)"
                onChange={(e) => {
                  onHandle(cleanHandle(e.target.value));
                  if (note) setNote('');
                }}
              />
            </span>
          </label>
          <button className="btn cta" disabled={busy || soldOut} onClick={() => void order()}>
            {soldOut ? (
              'Agotado'
            ) : (
              <span className="cta-text">
                {busy ? 'Abriendo la tienda…' : 'Ordena tu figura'}
                <small>Pago vía Shopify</small>
              </span>
            )}
          </button>
          {note && (
            <p className="order-note" role="alert">
              {note}
            </p>
          )}
          <p className="label order-legal">
            Al ordenar aceptas los <Link href="/terminos">términos y condiciones</Link> y el <Link href="/privacidad">aviso de privacidad</Link>.
          </p>
        </>
      )}
    </aside>
  );
}

export function Results(props: Props) {
  const { stats, handle } = props;
  const info = SOURCES[stats.source];
  const [side, setSide] = useState<Side>('front');
  const share = useCardShare(stats, handle);
  const viewer = useRef<HTMLDivElement>(null);
  const orderCol = useRef<HTMLDivElement>(null);
  // Two-column layout: the pack preview (web only, independent of the PDF) grows to the right column's height.
  const [colHeight, setColHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    const el = orderCol.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const wide = window.matchMedia('(min-width: 821px)');
    const update = () => setColHeight(wide.matches ? el.offsetHeight : undefined);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    wide.addEventListener('change', update);
    return () => {
      ro.disconnect();
      wide.removeEventListener('change', update);
    };
  }, []);

  // packaging_preview_viewed: once, when the pack is at least half on screen.
  useEffect(() => {
    const el = viewer.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          track('packaging_preview_viewed', { source: sourceParam(stats.source) });
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [stats.source]);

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
          <div className="pack-viewer" ref={viewer}>
            <Scaled width={PACK_SIZE.width} height={PACK_SIZE.height} className="shadow" fitHeight={colHeight} maxScale={colHeight ? 1.4 : 1}>
              {side === 'front' ? <PackFront stats={stats} handle={handle} /> : <PackBack stats={stats} handle={handle} />}
            </Scaled>
          </div>
          <div className="order-col" ref={orderCol}>
            <OrderPanel {...props} />
            <ShareBox share={share} />
          </div>
        </div>
      </section>

      <CardPreview share={share} />
    </div>
  );
}
