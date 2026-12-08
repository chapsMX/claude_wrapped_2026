import { forwardRef, type CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { fmtCompact, fmtHours, fmtInt, fmtSeconds, fmtShortDate, MONTHS_SHORT } from '@/lib/format';
import { SITE_HOST } from '@/lib/site';
import { SOURCES } from '@/lib/sources';
import { ContribGraph } from './ContribGraph';

export type CardFormat = 'story' | 'x';
export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  x: { width: 1200, height: 675 },
};

const C = { bg: '#0D0F12', dot: '#262B33', panel: '#15181D', line: '#262B33', text: '#F4F5F7', muted: '#8A93A0', soft: '#B8BFC9', lime: '#C6FF3D' };
const MONO = 'var(--mono)';
const DISPLAY = 'var(--display)';

/** Shrinks a display value so it fits a box of `width` px (Space Grotesk ≈ 0.58em per glyph). */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.58)));

type Props = { stats: WrappedStats; handle: string };

/** Each tile: label, the big number, and a small detail line. */
function tiles(stats: WrappedStats) {
  const msgs = stats.bestDay?.messages ?? 0;
  return [
    { k: '// palabras', v: fmtCompact(stats.words.total), d: `tú ${fmtCompact(stats.words.human)} · Claude ${fmtCompact(stats.words.assistant)}` },
    { k: '// líneas de código', v: fmtCompact(stats.codeLines), d: 'escritas por Claude' },
    { k: '// respuesta más larga', v: fmtSeconds(stats.maxResponseSeconds || null), d: `típica: ${fmtSeconds(stats.typicalResponseSeconds)}` },
    { k: '// día más activo', v: fmtShortDate(stats.bestDay?.date ?? null), d: `${fmtInt(msgs)} ${msgs === 1 ? 'mensaje' : 'mensajes'}` },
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

/** Which Wrapped this is: claude.ai or Claude Code. */
function SourceTag({ stats, scale }: { stats: WrappedStats; scale: number }) {
  return (
    <span style={{ border: `${Math.max(1, scale)}px solid ${C.lime}`, color: C.lime, fontWeight: 700, fontSize: 14 * scale, lineHeight: 1, padding: `${5 * scale}px ${10 * scale}px`, borderRadius: 6 * scale, whiteSpace: 'nowrap' }}>
      {SOURCES[stats.source].label}
    </span>
  );
}

/** Archetype block that sits right above the site bar. */
function Archetype({ stats, scale }: { stats: WrappedStats; scale: number }) {
  return (
    <div style={{ border: `${Math.max(1, scale)}px solid ${C.lime}`, borderRadius: 10 * scale, padding: `${8 * scale}px ${12 * scale}px`, display: 'flex', alignItems: 'center', gap: 12 * scale, background: 'rgba(198,255,61,0.05)' }}>
      <span style={{ background: C.lime, color: C.bg, fontWeight: 700, fontSize: 12 * scale, padding: `${1 * scale}px ${6 * scale}px`, borderRadius: 3 * scale }}>ARQUETIPO</span>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 22 * scale, color: C.text, whiteSpace: 'nowrap' }}>{stats.archetype.name}</span>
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, color: C.muted, marginTop: 18 }}>
        <span>
          <span style={{ color: C.lime }}>$</span> wrapped --year {stats.year}
        </span>
        <SourceTag stats={stats} scale={1.8} />
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.text, letterSpacing: '-0.03em' }}>
        <div style={{ fontSize: 72, lineHeight: 1 }}>Este año Claude</div>
        <div style={{ fontSize: 72, lineHeight: 1 }}>trabajó</div>
        <div style={{ fontSize: fit(hours, inner, 240), lineHeight: 0.95, color: C.lime, letterSpacing: '-0.05em', margin: '12px 0 4px' }}>{hours}</div>
        <div style={{ fontSize: 72, lineHeight: 1 }}>por mí</div>
      </div>
      <div style={{ height: 10, flexShrink: 0, background: C.lime, margin: '36px -88px' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {tiles(stats).map((t) => (
          <div key={t.k} style={{ border: `2px solid ${C.lime}`, borderRadius: 20, padding: '22px 32px', display: 'flex', flexDirection: 'column', gap: 4, background: 'rgba(198,255,61,0.05)' }}>
            <span style={{ fontSize: 26, color: C.muted }}>{t.k}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 68), lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t.v}</span>
            <span style={{ fontSize: 22, color: C.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.d}</span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, background: C.panel, border: `2px solid ${C.line}`, borderRadius: 20, padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, alignSelf: 'stretch' }}>
          <span style={{ fontWeight: 700 }}>gráfica de actividad</span>
          <span style={{ color: C.muted }}>{fmtInt(stats.activeDays)} días activo</span>
        </div>
        <ContribGraph daily={stats.daily} year={stats.year} cell={13} gap={3} radius={3} />
        <MonthAxis size={24} width={845} />
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <Archetype stats={stats} scale={1.8} />
      <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.lime, color: C.bg, borderRadius: 16, padding: '18px 28px' }}>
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
    <div ref={ref} style={root(1200, 675, '36px 48px 32px', 14)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${C.line}`, paddingBottom: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 700 }}>{handle ? `@${handle}` : 'claude wrapped'}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <SourceTag stats={stats} scale={1} />
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: C.lime }}>{stats.year}</span>
        </span>
      </div>

      <div style={{ flex: '1 1 auto', display: 'grid', gridTemplateColumns: `${left}px ${right}px`, gap: 40, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, letterSpacing: '-0.03em' }}>
            <div style={{ fontSize: 38, lineHeight: 1.05 }}>Este año Claude trabajó</div>
            <div style={{ fontSize: fit(hours, left, 140), lineHeight: 0.95, color: C.lime, letterSpacing: '-0.05em', margin: '8px 0 4px' }}>{hours}</div>
            <div style={{ fontSize: 38, lineHeight: 1.05 }}>por mí</div>
          </div>
          <div style={{ height: 5, background: C.lime, margin: '20px 0 0 -48px' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {tiles(stats).map((t) => (
              <div key={t.k} style={{ border: `1px solid ${C.lime}`, borderRadius: 12, padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 1, background: 'rgba(198,255,61,0.05)' }}>
                <span style={{ fontSize: 13, color: C.muted }}>{t.k}</span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 32), lineHeight: 1.15, whiteSpace: 'nowrap' }}>{t.v}</span>
                <span style={{ fontSize: 12, color: C.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.d}</span>
              </div>
            ))}
          </div>
          <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 12, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, alignSelf: 'stretch' }}>
              <span style={{ fontWeight: 700 }}>gráfica de actividad</span>
              <span style={{ color: C.muted }}>{fmtInt(stats.activeDays)} días activo</span>
            </div>
            <ContribGraph daily={stats.daily} year={stats.year} cell={8} gap={2} />
            <MonthAxis size={12} width={528} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        <div style={{ alignSelf: 'flex-start' }}>
          <Archetype stats={stats} scale={1} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.lime, color: C.bg, borderRadius: 10, padding: '9px 16px' }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>{SITE_HOST}</span>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span style={{ fontSize: 13 }}>No afiliado a Anthropic</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 20 }}>{stats.year}</span>
          </span>
        </div>
      </div>
    </div>
  );
});
