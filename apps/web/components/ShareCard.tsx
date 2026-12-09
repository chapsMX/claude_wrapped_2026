import { forwardRef, type CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { fmtCompact, fmtHours, fmtInt, fmtMaxResponse, fmtSeconds, fmtShortDate, MONTHS_SHORT } from '@/lib/format';
import { SITE_HOST } from '@/lib/site';
import { SOURCES } from '@/lib/sources';
import { displayWidthEm, fitDisplay } from '@/lib/textWidth';
import { T } from '@/lib/theme';
import { ContribGraph } from './ContribGraph';

export type CardFormat = 'story' | 'x';
export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  x: { width: 1200, height: 675 },
};

const MONO = 'var(--mono)';
const DISPLAY = 'var(--display)';

/** Shrinks a display value so it fits a box of `width` px (Space Grotesk ≈ 0.58em per glyph). */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.58)));

type Props = { stats: WrappedStats; handle: string };

/** The handle is what makes the card personal: big, on one line. */
const who = (handle: string) => `@${handle}`;
const fitHandle = (text: string, width: number, max: number, min: number) => fitDisplay(text, width, max, min, -0.04);

/** Each tile: label, the big number, and a small detail line. */
function tiles(stats: WrappedStats) {
  const msgs = stats.bestDay?.messages ?? 0;
  return [
    { k: '// palabras', v: fmtCompact(stats.words.total), d: `tú ${fmtCompact(stats.words.human)} · Claude ${fmtCompact(stats.words.assistant)}` },
    { k: '// líneas de código', v: fmtCompact(stats.codeLines), d: 'escritas por Claude' },
    { k: '// respuesta más larga', v: fmtMaxResponse(stats), d: `típica: ${fmtSeconds(stats.typicalResponseSeconds)}` },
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
    backgroundColor: T.page,
    ...(T.dots ? { backgroundImage: `radial-gradient(${T.dots} ${dot / 12}px, transparent ${dot / 12}px)`, backgroundSize: `${dot}px ${dot}px` } : {}),
    fontFamily: MONO,
    color: T.ink,
  };
}

function MonthAxis({ size, width }: { size: number; width: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', width, fontSize: size, color: T.dim }}>
      {[0, 3, 6, 9, 11].map((m) => (
        <span key={m}>{MONTHS_SHORT[m]}</span>
      ))}
    </div>
  );
}

/** Which Wrapped this is, in display type: "Claude Code Wrapped 2026" / "Claude.ai Wrapped 2026". */
const brandText = (stats: WrappedStats) => `${SOURCES[stats.source].title} Wrapped ${stats.year}`;
const brandWidth = (stats: WrappedStats, size: number) => displayWidthEm(brandText(stats), -0.03) * size;
function Brand({ stats, size }: { stats: WrappedStats; size: number }) {
  return (
    <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '-0.03em', color: T.ink, whiteSpace: 'nowrap' }}>
      {SOURCES[stats.source].title} Wrapped <span style={{ color: T.accent }}>{stats.year}</span>
    </span>
  );
}

/** Who worked, in the hero line: Claude Code names itself; claude.ai is just Claude. */
const worker = (stats: WrappedStats) => (stats.source === 'claude-code' ? 'Claude Code' : 'Claude');

/** Archetype block that sits right above the site bar. */
function Archetype({ stats, scale }: { stats: WrappedStats; scale: number }) {
  return (
    <div style={{ border: `${Math.max(1, scale)}px solid ${T.line}`, borderRadius: 10 * scale, padding: `${8 * scale}px ${12 * scale}px`, display: 'flex', alignItems: 'center', gap: 12 * scale, background: T.panel }}>
      <span style={{ background: T.accent, color: T.cream, fontWeight: 700, fontSize: 12 * scale, padding: `${1 * scale}px ${6 * scale}px`, borderRadius: 3 * scale }}>ARQUETIPO</span>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 22 * scale, color: T.ink, whiteSpace: 'nowrap' }}>{stats.archetype.name}</span>
    </div>
  );
}

export const StoryCard = forwardRef<HTMLDivElement, Props>(function StoryCard({ stats, handle }, ref) {
  const hours = fmtHours(stats.workHours);
  const inner = 1080 - 88 * 2;
  const tileInner = (inner - 24) / 2 - 64;
  return (
    <div ref={ref} style={root(1080, 1920, '96px 88px 80px', 24)}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, borderBottom: `2px solid ${T.line}`, paddingBottom: 22 }}>
        {handle && (
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fitHandle(who(handle), inner, 96, 56), lineHeight: 1, letterSpacing: '-0.04em', whiteSpace: 'nowrap' }}>{who(handle)}</span>
        )}
        <Brand stats={stats} size={Math.min(handle ? 64 : 80, Math.floor(inner / displayWidthEm(brandText(stats), -0.03)))} />
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: T.ink, letterSpacing: '-0.03em' }}>
        <div style={{ fontSize: fitDisplay(`Este año ${worker(stats)}`, inner, 72, 48, -0.03), lineHeight: 1, whiteSpace: 'nowrap' }}>Este año {worker(stats)}</div>
        <div style={{ fontSize: 72, lineHeight: 1 }}>trabajó</div>
        <div style={{ fontSize: fit(hours, inner, 240), lineHeight: 0.95, color: T.accent, letterSpacing: '-0.05em', margin: '12px 0 4px' }}>{hours}</div>
        <div style={{ fontSize: 72, lineHeight: 1 }}>por mí</div>
      </div>
      <div style={{ height: 10, flexShrink: 0, background: T.accent, margin: '36px -88px' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {tiles(stats).map((t) => (
          <div key={t.k} style={{ border: `2px solid ${T.line}`, borderRadius: 20, padding: '22px 32px', display: 'flex', flexDirection: 'column', gap: 4, background: T.panel }}>
            <span style={{ fontSize: 26, color: T.dim }}>{t.k}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 68), lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t.v}</span>
            <span style={{ fontSize: 22, color: T.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.d}</span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, background: T.panel, border: `2px solid ${T.line}`, borderRadius: 20, padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, alignSelf: 'stretch' }}>
          <span style={{ fontWeight: 700 }}>gráfica de actividad</span>
          <span style={{ color: T.dim }}>{fmtInt(stats.activeDays)} días activo</span>
        </div>
        <ContribGraph daily={stats.daily} year={stats.year} cell={13} gap={3} radius={3} />
        <MonthAxis size={24} width={845} />
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <Archetype stats={stats} scale={1.8} />
      <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: T.brown, color: T.cream, borderRadius: 16, padding: '18px 28px' }}>
        <span style={{ fontSize: 30, fontWeight: 700 }}>{SITE_HOST}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40 }}>{stats.year}</span>
      </div>
      <p style={{ margin: '18px 0 0', textAlign: 'center', fontSize: 24, color: T.dim }}>No afiliado a Anthropic</p>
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${T.line}`, paddingBottom: 10 }}>
        {handle ? (
          <>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fitHandle(who(handle), 1200 - 96 - brandWidth(stats, 34) - 24, 44, 26), lineHeight: 1, letterSpacing: '-0.04em', whiteSpace: 'nowrap' }}>{who(handle)}</span>
            <Brand stats={stats} size={34} />
          </>
        ) : (
          <Brand stats={stats} size={44} />
        )}
      </div>

      <div style={{ flex: '1 1 auto', display: 'grid', gridTemplateColumns: `${left}px ${right}px`, gap: 40, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, letterSpacing: '-0.03em' }}>
            <div style={{ fontSize: fitDisplay(`Este año ${worker(stats)} trabajó`, left, 38, 28, -0.03), lineHeight: 1.05, whiteSpace: 'nowrap' }}>Este año {worker(stats)} trabajó</div>
            <div style={{ fontSize: fit(hours, left, 140), lineHeight: 0.95, color: T.accent, letterSpacing: '-0.05em', margin: '8px 0 4px' }}>{hours}</div>
            <div style={{ fontSize: 38, lineHeight: 1.05 }}>por mí</div>
          </div>
          <div style={{ height: 5, background: T.accent, margin: '20px 0 0 -48px' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {tiles(stats).map((t) => (
              <div key={t.k} style={{ border: `1px solid ${T.line}`, borderRadius: 12, padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 1, background: T.panel }}>
                <span style={{ fontSize: 13, color: T.dim }}>{t.k}</span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fit(t.v, tileInner, 32), lineHeight: 1.15, whiteSpace: 'nowrap' }}>{t.v}</span>
                <span style={{ fontSize: 12, color: T.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.d}</span>
              </div>
            ))}
          </div>
          <div style={{ background: T.panel, border: `1px solid ${T.line}`, borderRadius: 12, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, alignSelf: 'stretch' }}>
              <span style={{ fontWeight: 700 }}>gráfica de actividad</span>
              <span style={{ color: T.dim }}>{fmtInt(stats.activeDays)} días activo</span>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: T.brown, color: T.cream, borderRadius: 10, padding: '9px 16px' }}>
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
