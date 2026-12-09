'use client';
import { useEffect, useRef, useState } from 'react';
import type { Source } from '@cwrapped/core';
import { track, sourceParam } from '@/lib/analytics';

/**
 * Product photos in the order panel: four thumbnails that open a viewer (← → to move, Esc to close).
 * Files: public/producto/<prefix><Name>(-thumb).webp, made from public/<prefix><Name>.jpg.
 */
const PHOTOS = [
  { name: 'Empaque', alt: 'El empaque con la figura en su blister' },
  { name: 'Ficha', alt: 'Ficha del producto con medidas y especificaciones' },
  { name: 'Librero', alt: 'El empaque en un librero' },
  { name: 'Pared', alt: 'El empaque colgado en la pared, junto a otras figuras' },
] as const;

const PREFIX: Record<Source, string> = { 'claude-ai': 'ai', 'claude-code': 'code' };

export function ProductGallery({ source }: { source: Source }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const src = (i: number, thumb = false) => `/producto/${PREFIX[source]}${PHOTOS[i]!.name}${thumb ? '-thumb' : ''}.webp`;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const show = (i: number) => {
    setOpen(i);
    track('product_photo_opened', { source: sourceParam(source), photo: PHOTOS[i]!.name.toLowerCase() as Lowercase<(typeof PHOTOS)[number]['name']> });
  };
  const move = (step: number) => setOpen((i) => (i === null ? i : (i + step + PHOTOS.length) % PHOTOS.length));

  return (
    <>
      <div className="gallery" role="list" aria-label="Fotos del producto">
        {PHOTOS.map((p, i) => (
          <button key={p.name} type="button" role="listitem" className="gallery-thumb" onClick={() => show(i)} aria-label={`Ver foto: ${p.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(i, true)} alt="" width={120} height={120} loading="lazy" />
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        className="gallery-viewer"
        aria-label="Fotos del producto"
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        {open !== null && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(open)} alt={PHOTOS[open]!.alt} />
            <figcaption>
              <button type="button" className="gallery-nav" onClick={() => move(-1)} aria-label="Foto anterior">
                ←
              </button>
              <span>
                {PHOTOS[open]!.alt} · {open + 1}/{PHOTOS.length}
              </span>
              <button type="button" className="gallery-nav" onClick={() => move(1)} aria-label="Foto siguiente">
                →
              </button>
            </figcaption>
            <button type="button" className="gallery-close" onClick={() => setOpen(null)} aria-label="Cerrar">
              ×
            </button>
          </figure>
        )}
      </dialog>
    </>
  );
}
