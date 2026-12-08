/**
 * Letter-size print sheet (816×1056 px at 96 ppi), from design/packaging/PrintFront
 * and PrintBack: the 590×816 pack with crop marks, the piece number with its
 * product, the order and the buyer. Rendered on the server into the order PDF.
 */
import type { CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { EDITION_SIZE } from '@/lib/site';
import { PackBack, PackFront } from './Packaging';

export const PRINT_SIZE = { width: 816, height: 1056 };

export type PrintInfo = {
  stats: WrappedStats;
  handle: string;
  edition: number;
  /** Shopify order number, without the #. */
  orderNumber: string;
  buyer: string;
  /** e.g. CLAUDE.AI or CLAUDE CODE, printed next to the number. */
  productLabel: string;
  fileName: string;
};

const pad = (n: number) => String(n).padStart(4, '0');

const mark = (style: CSSProperties) => <div aria-hidden style={{ position: 'absolute', background: '#000000', ...style }} />;

function CropMarks() {
  return (
    <>
      {mark({ left: 124, top: 95, width: 1, height: 19 })}
      {mark({ left: 124, top: 942, width: 1, height: 19 })}
      {mark({ left: 691, top: 95, width: 1, height: 19 })}
      {mark({ left: 691, top: 942, width: 1, height: 19 })}
      {mark({ left: 88, top: 131, width: 19, height: 1 })}
      {mark({ left: 709, top: 131, width: 19, height: 1 })}
      {mark({ left: 88, top: 925, width: 19, height: 1 })}
      {mark({ left: 709, top: 925, width: 19, height: 1 })}
    </>
  );
}

export function PrintSheet({ side, info }: { side: 'front' | 'back'; info: PrintInfo }) {
  const { stats, handle, edition, orderNumber, buyer, productLabel, fileName } = info;
  const sideLabel = side === 'front' ? 'Frente' : 'Reverso';
  return (
    <div
      style={{
        position: 'relative',
        width: PRINT_SIZE.width,
        height: PRINT_SIZE.height,
        background: '#FFFFFF',
        overflow: 'hidden',
        fontFamily: 'var(--mono)',
        breakAfter: 'page',
      }}
    >
      <div style={{ position: 'absolute', left: 113, top: 120, width: 590, height: 816 }}>
        {side === 'front' ? <PackFront stats={stats} handle={handle} edition={edition} /> : <PackBack stats={stats} handle={handle} edition={edition} />}
      </div>
      <CropMarks />
      <div style={{ position: 'absolute', left: 48, right: 48, top: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: '#111111' }}>
        <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 30, lineHeight: 1 }}>
          <span style={{ fontSize: 16, letterSpacing: 2, marginRight: 10 }}>{productLabel} ·</span>
          {pad(edition)}
          <span style={{ color: '#777777' }}>/{EDITION_SIZE}</span>
        </span>
        <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: 2 }}>
          {sideLabel.toUpperCase()} · PEDIDO #{orderNumber}
        </span>
      </div>
      <div style={{ position: 'absolute', left: 48, right: 48, top: 976, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: '#333333' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span>
            <strong style={{ color: '#111111' }}>Comprador:</strong> {buyer}
          </span>
          <span>
            <strong style={{ color: '#111111' }}>Pieza:</strong> {productLabel} {pad(edition)} de {EDITION_SIZE}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span>
            <strong style={{ color: '#111111' }}>Archivo:</strong> {fileName}
          </span>
          <span style={{ color: '#666666' }}>{sideLabel} · corte 150 × 210 mm · rebase 3 mm · carta</span>
        </div>
      </div>
    </div>
  );
}
