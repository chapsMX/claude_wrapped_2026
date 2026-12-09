/**
 * Packaging, front and back (590×816 px = 156×216 mm with 3 mm bleed at 96 ppi).
 * Layout from docs/ref-tema-claro; colors from the active theme (lib/theme.ts).
 * The top 18 mm stay empty for the euroslot, which is printed as a die-cut guide.
 */
import type { CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { days, fmtCompact, fmtHour, fmtHours, fmtInt, fmtKwh, fmtMaxResponse, fmtMonth, fmtSeconds, fmtShortDate, fmtTokens, fmtUsd, hourLevel, WEEKDAYS_SHORT } from '@/lib/format';
import { EDITION_PLACEHOLDER, EDITION_SIZE, padEdition, SITE_URL } from '@/lib/site';
import { SOURCES } from '@/lib/sources';
import { fitDisplay } from '@/lib/textWidth';
import { T } from '@/lib/theme';
import { ClaudeMark } from './ClaudeMark';
import { ContribGraph } from './ContribGraph';

export const PACK_SIZE = { width: 590, height: 816 };

const MONO = 'var(--mono)';
const DISPLAY = 'var(--display)';
/** Content width inside the 41 px side margins (8 mm safe zone + 3 mm bleed). */
const INNER = 590 - 41 * 2;

const sheet: CSSProperties = {
  position: 'relative',
  width: 590,
  height: 816,
  boxSizing: 'border-box',
  overflow: 'hidden',
  backgroundColor: T.page,
  padding: '80px 41px 41px 41px',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontFamily: MONO,
  fontSize: 12,
  color: T.ink,
};
const panel: CSSProperties = { background: T.panel, border: `1px solid ${T.line}`, borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column' };
const corner = (pos: CSSProperties): CSSProperties => ({ position: 'absolute', width: 14, height: 14, ...pos });
const cornerLine = `2px solid ${T.accent}`;

/** `edition`: the piece number, assigned at payment. The web preview shows the placeholder. */
/** print: the PDF for the printer, which leaves out the euroslot guide (the die is cut apart). */
type Props = { stats: WrappedStats; handle: string; edition?: number; print?: boolean };

const atHandle = (handle: string) => `@${handle || 'tu_handle'}`;
const hasExport = (s: WrappedStats) => s.source === 'claude-ai';

/** JetBrains Mono: 0.6 em per character. */
const monoWidth = (text: string, size: number, letterSpacing = 0) => text.length * (size * 0.6 + letterSpacing);

/** Euroslot: 30 × 6 mm slot with round ends, top edge 7 mm below the cut, plus a Ø 10 mm half circle. Same spot on both faces. */
function Euroslot() {
  return (
    <svg aria-hidden style={{ position: 'absolute', left: 0, top: 0 }} width={590} height={90} viewBox="0 0 590 90">
      <path
        d="M 238.5 38 L 276 38 A 19 19 0 0 1 314 38 L 351.5 38 A 11.5 11.5 0 0 1 351.5 61 L 238.5 61 A 11.5 11.5 0 0 1 238.5 38 Z"
        fill="none"
        stroke={T.euroslot}
        strokeWidth={1}
        strokeDasharray="3 2"
      />
    </svg>
  );
}

export function PackFront({ stats, handle, edition = EDITION_PLACEHOLDER, print = false }: Props) {
  const info = SOURCES[stats.source];
  // Same order for both services: work → volume → chats/sessions → tokens. Cost and energy
  // go on the back as estimates ("costo a precio de API", never "gasto").
  const facts = [
    { k: '// claude trabajó para ti', v: fmtHours(stats.workHours) },
    hasExport(stats)
      ? { k: '// palabras', v: fmtCompact(stats.words.total) }
      : { k: '// líneas de código', v: fmtCompact(stats.codeLines) },
    { k: `// ${info.chats}`, v: fmtInt(stats.chats) },
    { k: `// tokens${stats.tokens.isEstimate ? ' (est.)' : ''}`, v: fmtTokens(stats.tokens.total, stats.tokens.isEstimate), accent: true },
  ];
  const title = `${info.title} Wrapped`;
  const titleSize = fitDisplay(title, INNER, 49, 36, -0.037);
  const who = atHandle(handle);
  // "CLAUDE.AI YEARLY USAGE // 01" → two lines: "CLAUDE.AI YEARLY" / "USAGE // 01".
  const usage = info.packLine.split(' USAGE')[0] ?? info.packLine;
  // The handle gets what the usage label leaves (gap 12 px + 4 px of slack). A normal 20-character handle lands near 28 px, as
  // asked; a very wide 20-character handle may go a little smaller rather than overflow.
  const handleSize = fitDisplay(who, INNER - monoWidth(usage, 12, 1) - 16, 40, 18, -0.04);

  return (
    <div style={sheet}>
      {!print && <Euroslot />}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: titleSize, lineHeight: 0.95, letterSpacing: '-0.037em', color: T.ink, textAlign: 'center', whiteSpace: 'nowrap' }}>
          {title}
          <br />
          <span style={{ color: T.accent }}>{stats.year}</span>
        </h1>
        <div aria-hidden style={{ alignSelf: 'stretch', height: 5, background: T.accent, margin: '2px -41px 0' }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '2px 0 4px', borderBottom: `1px solid ${T.line}` }}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: handleSize, lineHeight: 1, letterSpacing: '-0.04em', color: T.ink, whiteSpace: 'nowrap' }}>{who}</span>
        <span style={{ flex: '0 0 auto', fontWeight: 700, letterSpacing: 1, lineHeight: 1.35, textAlign: 'right', color: T.dim }}>
          {usage}
          <br />
          USAGE // 01
        </span>
      </div>

      <div style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
        <div style={{ flex: '0 0 283px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 8, padding: 8, borderRadius: 12, background: T.blister, border: `1px solid ${T.line}` }}>
          {/* Slot for the 60 × 40 mm figure. */}
          <div style={{ position: 'relative', height: 189, borderRadius: 8, border: `1px dashed ${T.dim}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div aria-hidden style={corner({ top: 7, left: 7, borderTop: cornerLine, borderLeft: cornerLine })} />
            <div aria-hidden style={corner({ top: 7, right: 7, borderTop: cornerLine, borderRight: cornerLine })} />
            <div aria-hidden style={corner({ bottom: 7, left: 7, borderBottom: cornerLine, borderLeft: cornerLine })} />
            <div aria-hidden style={corner({ bottom: 7, right: 7, borderBottom: cornerLine, borderRight: cornerLine })} />
            <ClaudeMark style={{ width: 116, height: 116, marginTop: -14, display: 'block' }} />
            {/* Web preview only: the figure in its blister, over the slot. The PDF keeps the logo, the real figure goes on top. */}
            {!print && (
              // Plain <img>: the pack also renders outside Next (tests). empaqueFigura.webp is a 720 px copy of empaqueFigura.png.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/empaqueFigura.webp"
                alt="Figura impresa en 3D dentro de su blister"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', borderRadius: 7, zIndex: 1 }}
              />
            )}
            <span style={{ position: 'absolute', left: 0, right: 0, bottom: 6, lineHeight: 1, textAlign: 'center', color: T.dim }}>
              <span style={{ color: T.accent }}>SLOT_01 · figura</span> · 60 × 40 mm
            </span>
          </div>
          <div style={{ height: 44, boxSizing: 'border-box', borderRadius: 8, background: T.accent, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '0 10px' }}>
            <span style={{ fontWeight: 700, color: T.cream, whiteSpace: 'nowrap' }}>EDICIÓN LIMITADA</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 19, color: T.cream, whiteSpace: 'nowrap' }}>
              {edition > 0 ? padEdition(edition) : edition}/{EDITION_SIZE}
            </span>
          </div>
        </div>

        <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {facts.map((f) => (
            <div key={f.k} style={{ borderTop: `1px solid ${T.line}`, paddingTop: 4, display: 'flex', flexDirection: 'column' }}>
              <span style={{ color: T.dim }}>{f.k}</span>
              <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, lineHeight: 1.05, color: f.accent ? T.accent : T.ink }}>{f.v}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...panel, gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700 }}>gráfica de actividad</span>
          <span style={{ color: T.dim }}>
            {fmtInt(stats.activeDays)} días activo · racha {days(stats.streak)}
          </span>
        </div>
        <ContribGraph daily={stats.daily} year={stats.year} cell={7} gap={2} />
        <div style={{ display: 'flex', justifyContent: 'space-between', color: T.dim }}>
          <span>ene</span><span>abr</span><span>jul</span><span>oct</span><span>dic</span>
        </div>
      </div>

      <div style={{ border: `1px solid ${T.line}`, background: T.panel, borderRadius: 10, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ alignSelf: 'flex-start', background: T.accent, color: T.cream, fontWeight: 700, padding: '1px 6px', borderRadius: 3 }}>ARQUETIPO</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18 }}>{stats.archetype.name}</span>
        </div>
        <span style={{ flex: '1 1 auto', lineHeight: 1.4, color: T.soft, borderLeft: `1px solid ${T.line}`, paddingLeft: 12 }}>{stats.archetype.description}</span>
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: T.brown, color: T.cream, borderRadius: 8, padding: '7px 12px' }}>
        <span style={{ fontWeight: 700 }}>{SITE_URL}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18 }}>{stats.year}</span>
      </div>
      <p style={{ margin: 0, textAlign: 'center', color: T.dim }}>
        {hasExport(stats) ? 'Hecho con tu export de claude.ai' : 'Hecho con tus sesiones de Claude Code'} · No afiliado a Anthropic
      </p>
    </div>
  );
}

const BARCODE = [3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 4, 1, 1, 3, 2, 1, 2, 1, 4, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3];

export function PackBack({ stats, handle, edition = EDITION_PLACEHOLDER, print = false }: Props) {
  const peak = stats.peak ? `pico: ${WEEKDAYS_SHORT[stats.peak.weekday]} ${fmtHour(stats.peak.hour)}` : 'pico: —';
  const humanPct = stats.words.total ? Math.round((stats.words.human / stats.words.total) * 100) : 50;
  const topMax = stats.tools.top[0]?.calls ?? 0;
  const info = SOURCES[stats.source];
  // Chats/sessions are on the front and words in tokens.split, so the list opens with the two estimates.
  const list = [
    { k: 'costo_api_est', v: fmtUsd(stats.cost.usd, true) },
    { k: 'energía_est', v: `~${fmtKwh(stats.energyKwh)}` },
    { k: 'racha_max', v: days(stats.streak) },
    { k: 'día_récord', v: fmtShortDate(stats.bestDay?.date ?? null) },
    { k: info.longest, v: `${fmtInt(stats.longestChat.messages)} msgs` },
    { k: 'mes_top', v: fmtMonth(stats.bestMonth?.month) },
    { k: 'archivos', v: fmtInt(stats.files) },
    { k: 'herramientas_distintas', v: fmtInt(stats.tools.distinct) },
    { k: info.first, v: fmtShortDate(stats.firstActivity) },
    { k: 'resp_típica', v: fmtSeconds(stats.typicalResponseSeconds) },
    { k: 'msgs_de_madrugada', v: fmtInt(stats.nightMessages) },
    { k: 'resp_más_larga', v: fmtMaxResponse(stats) },
    hasExport(stats) ? { k: 'imágenes', v: fmtInt(stats.images) } : { k: 'subagentes', v: fmtInt(stats.tools.subagents) },
    { k: 'búsquedas_web', v: fmtInt(stats.tools.webSearches) },
  ];
  const code = `${stats.year}-${String(stats.activeDays).padStart(3, '0')}-${padEdition(edition)}`;
  const who = atHandle(handle);
  const tokens = `${fmtTokens(stats.tokens.total, stats.tokens.isEstimate)} tokens${stats.tokens.isEstimate ? ' (est.)' : ''}`;

  // claude.ai: the export's JSON; Claude Code: the command that made it.
  const prompt = stats.source === 'claude-code' ? 'npx claude-code-wrapped-2026' : `cat wrapped_${stats.year}.json`;
  // The longer command goes at 14 px so a 20-character handle still fits beside it.
  const promptSize = stats.source === 'claude-code' ? 14 : 15;
  return (
    <div style={sheet}>
      {!print && <Euroslot />}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, borderBottom: `1px solid ${T.line}`, paddingBottom: 6 }}>
        <h1 style={{ margin: 0, fontSize: promptSize, fontWeight: 700, whiteSpace: 'nowrap' }}>
          <span style={{ background: T.accent, color: T.cream, padding: '0 5px', borderRadius: 3 }}>$</span> {prompt}
        </h1>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fitDisplay(who, INNER - monoWidth(`$ ${prompt}`, promptSize) - 26, 20, 12), color: T.accent, whiteSpace: 'nowrap' }}>{who}</span>
      </div>

      <div style={{ ...panel, gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700 }}>activity[día][hora]</span>
          <span style={{ color: T.dim }}>{peak}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {stats.hourWeekday.map((row, d) => (
            <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <span style={{ width: 30, lineHeight: '10px', color: T.dim }}>{WEEKDAYS_SHORT[d]}</span>
              {row.map((v, h) => (
                <div key={h} style={{ flex: 1, height: 10, borderRadius: 1, background: hourLevel(v) }} />
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: T.dim, paddingLeft: 32 }}>
          <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        <div style={{ ...panel, gap: 6 }}>
          <span style={{ fontWeight: 700 }}>tokens.split</span>
          <div style={{ display: 'flex', height: 10, borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: `${humanPct}%`, background: T.brown }} />
            <div style={{ width: `${100 - humanPct}%`, background: T.accent }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>tú {fmtCompact(stats.words.human)}</span>
            <span style={{ color: T.accent }}>IA {fmtCompact(stats.words.assistant)}</span>
          </div>
          <span style={{ color: T.dim }}>palabras · ratio {stats.words.ratio}×</span>
        </div>
        <div style={{ ...panel, gap: 3 }}>
          <span style={{ fontWeight: 700 }}>
            tools.top <span style={{ color: T.dim, fontWeight: 400 }}>{fmtInt(stats.tools.total)}</span>
          </span>
          {stats.tools.top.length === 0 && <span style={{ color: T.dim }}>sin herramientas este año</span>}
          {stats.tools.top.slice(0, 5).map((t) => (
            <div key={t.category} style={{ display: 'flex', alignItems: 'center', gap: 6, lineHeight: '15px' }}>
              <span style={{ width: 64 }}>{t.label}</span>
              <div style={{ flex: 1, height: 6, background: T.barTrack, borderRadius: 2 }}>
                <div style={{ height: '100%', borderRadius: 2, background: T.accent, width: `${topMax ? Math.round((t.calls / topMax) * 100) : 0}%` }} />
              </div>
              <span style={{ width: 28, textAlign: 'right', color: T.dim }}>{fmtInt(t.calls)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px 8px' }}>
        {list.map((s) => (
          <div key={s.k} style={{ background: T.panel, border: `1px solid ${T.line}`, borderRadius: 8, padding: '3px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ color: T.dim }}>{s.k}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{s.v}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: '1 1 auto', border: `1px dashed ${T.accent}`, borderRadius: 8, padding: '6px 10px', lineHeight: 1.35, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ color: T.accent, fontWeight: 700 }}>WARN</span>
          <span style={{ color: T.soft }}>{tokens} · no apto para humanos sin café</span>
        </div>
        <div style={{ flex: '0 0 140px', background: T.codeBg, border: `1px solid ${T.line}`, borderRadius: 6, padding: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <div role="img" aria-label="Código de barras" style={{ display: 'flex', alignItems: 'stretch', height: 30, gap: 1 }}>
            {BARCODE.map((w, i) => (
              <div key={i} style={{ width: Math.max(1, Math.round(w * 0.7)), background: i % 2 === 0 ? T.codeInk : 'transparent' }} />
            ))}
          </div>
          <span style={{ color: T.codeInk }}>{code}</span>
        </div>
      </div>
      <p style={{ margin: 0, textAlign: 'center', lineHeight: 1.35, color: T.dim }}>
        est. = estimado · no son datos de Anthropic
        <br />
        {hasExport(stats) ? 'Calculado en tu navegador' : 'Calculado en tu compu'} · No afiliado a Anthropic
      </p>
    </div>
  );
}
