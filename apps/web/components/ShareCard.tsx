import { forwardRef, type CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { days, fmtHours, fmtInt, fmtMonth, MONTHS_SHORT } from '@/lib/format';
import { SITE_HOST } from '@/lib/site';
import { ContribGraph } from './ContribGraph';

export type CardFormat = 'story' | 'x';
export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  x: { width: 1200, height: 675 },
};

const C = { bg: '#0D0F12', dot: '#262B33', panel: '#15181D', line: '#262B33', text: '#F4F5F7', muted: '#8A93A0', lime: '#C6FF3D' };
const MONO = 'var(--mono)';
const DISPLAY = 'var(--display)';

/** Shrinks a display value so it fits a box of `width` px (Space Grotesk ≈ 0.58em per glyph). */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.58)));

type Props = { stats: WrappedStats; handle: string };

function tiles(stats: WrappedStats) {
  return [
    { k: '// racha', v: days(stats.streak) },
    { k: '// días activos', v: fmtInt(stats.activeDays) },
    { k: '// mejor mes', v: fmtMonth(stats.bestMonth?.month) },
    { k: '// arquetipo', v: stats.archetype.name },
  ];
}

function root(width: number, height: number, padding: string, dot: number): CSSProperties {
  return {
    position: 'relative',
    width,
    height,
    overflow: 'hidden',
    boxSizing: 'border-box',
    padding,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: C.bg,
    backgroundImage: `radial-gradient(${C.dot} ${dot / 12}px, transparent ${dot / 12}px)`,
    backgroundSize: `${dot}px ${dot}px`,
    fontFamily: MONO,
    color: C.text,
  };
}

function MonthAxis({ size, width }: { size: number; width: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', width, fontSize: size, color: C.muted }}>
      {[0, 3, 6, 9, 11].map((m) => (
        <span key={m}>{MONTHS_SHORT[m]}</span>
      ))}
    </div>
  );
}

export const StoryCard = forwardRef<HTMLDivElement, Props>(function StoryCard({ stats, handle }, ref) {
  const hours = fmtHours(stats.workHours);
  const inner = 1080 - 88 * 2;
  const tileInner = (inner - 24) / 2 - 64;
  return (
    <div ref={ref} style={root(1080, 1920, '96px 88px 80px', 24)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `2px solid ${C.line}`, paddingBottom: 18 }}>
        <span style={{ fontSize: 40, fontWeight: 700 }}>{handle ? `@${handle}` : 'claude wrapped'}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 56, color: C.lime }}>{stats.year}</span>
      </div>
      <div style={{ fontSize: 26, color: C.muted, marginTop: 18 }}>
        <span style={{ color: C.lime }}>$</span> wrapped --year {stats.year}
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.text, letterSpacing: '-0.03em' }}>
        <div style={{ fontSize: 80, lineHeight: 1 }}>Este año Claude</div>
        <div style={{ fontSize: 80, lineHeight: 1 }}>trabajó</div>
        <div style={{ fontSize: fit(hours, inner, 300), lineHeight: 0.95, color: C.lime, letterSpacing: '-0.05em', margin: '12px 0 4px' }}>{hours}</div>
        <div style={{ fontSize: 80, lineHeight: 1 }}>por mí</div>
      </div>
      <div style={{ height: 10, background: C.lime, margin: '48px -88px' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {tiles(stats).map((t) => (
          <div key={t.k} style={{ border: `2px solid ${C.lime}`, borderRadius: 20, padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 6, background: 'rgba(198,255,61,0.05)' }}>
            <span style={{ fontSize: 26, color: C.muted }}>{t.k}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 68), lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t.v}</span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, background: C.panel, border: `2px solid ${C.line}`, borderRadius: 20, padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, alignSelf: 'stretch' }}>
          <span style={{ fontWeight: 700 }}>contribuciones.{stats.year}</span>
          <span style={{ color: C.muted }}>{fmtInt(stats.activeDays)} días activo</span>
        </div>
        <ContribGraph daily={stats.daily} year={stats.year} cell={13} gap={3} radius={3} />
        <MonthAxis size={24} width={845} />
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.lime, color: C.bg, borderRadius: 16, padding: '18px 28px' }}>
        <span style={{ fontSize: 30, fontWeight: 700 }}>{SITE_HOST}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40 }}>{stats.year}</span>
      </div>
      <p style={{ margin: '18px 0 0', textAlign: 'center', fontSize: 24, color: C.muted }}>No afiliado a Anthropic</p>
    </div>
  );
});

export const XCard = forwardRef<HTMLDivElement, Props>(function XCard({ stats, handle }, ref) {
  const hours = fmtHours(stats.workHours);
  const left = 470;
  const right = 1200 - 48 * 2 - left - 40;
  const tileInner = (right - 12) / 2 - 32;
  return (
    <div ref={ref} style={root(1200, 675, '40px 48px 36px', 14)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${C.line}`, paddingBottom: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 700 }}>{handle ? `@${handle}` : 'claude wrapped'}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: C.lime }}>{stats.year}</span>
      </div>

      <div style={{ flex: '1 1 auto', display: 'grid', gridTemplateColumns: `${left}px ${right}px`, gap: 40, alignItems: 'center' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, letterSpacing: '-0.03em' }}>
          <div style={{ fontSize: 38, lineHeight: 1.05 }}>Este año Claude trabajó</div>
          <div style={{ fontSize: fit(hours, left, 150), lineHeight: 0.95, color: C.lime, letterSpacing: '-0.05em', margin: '8px 0 4px' }}>{hours}</div>
          <div style={{ fontSize: 38, lineHeight: 1.05 }}>por mí</div>
          <div style={{ height: 5, background: C.lime, margin: '22px 0 0 -48px' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {tiles(stats).map((t) => (
              <div key={t.k} style={{ border: `1px solid ${C.lime}`, borderRadius: 12, padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: 2, background: 'rgba(198,255,61,0.05)' }}>
                <span style={{ fontSize: 14, color: C.muted }}>{t.k}</span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 34), lineHeight: 1.15, whiteSpace: 'nowrap' }}>{t.v}</span>
              </div>
            ))}
          </div>
          <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, alignSelf: 'stretch' }}>
              <span style={{ fontWeight: 700 }}>contribuciones.{stats.year}</span>
              <span style={{ color: C.muted }}>{fmtInt(stats.activeDays)} días activo</span>
            </div>
            <ContribGraph daily={stats.daily} year={stats.year} cell={8} gap={2} />
            <MonthAxis size={13} width={528} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.lime, color: C.bg, borderRadius: 10, padding: '9px 16px' }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{SITE_HOST}</span>
        <span style={{ fontSize: 14 }}>No afiliado a Anthropic</span>
      </div>
    </div>
  );
});
