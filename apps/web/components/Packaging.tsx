/**
 * Packaging preview, reimplemented 1:1 from design/packaging/Main.dc.html and
 * Back.dc.html (590×816 px = 156×216 mm with bleed at 96 ppi).
 */
import type { CSSProperties } from 'react';
import type { WrappedStats } from '@cwrapped/core';
import { days, fmtCompact, fmtHour, fmtHours, fmtInt, fmtKwh, fmtMaxResponse, fmtMonth, fmtSeconds, fmtShortDate, fmtTokens, fmtUsd, hourLevel, WEEKDAYS_SHORT } from '@/lib/format';
import { EDITION_PLACEHOLDER, EDITION_SIZE, padEdition, SITE_URL } from '@/lib/site';
import { SOURCES } from '@/lib/sources';
import { ContribGraph } from './ContribGraph';

export const PACK_SIZE = { width: 590, height: 816 };

const MONO = 'var(--mono)';
const DISPLAY = 'var(--display)';
const sheet: CSSProperties = {
  position: 'relative',
  width: 590,
  height: 816,
  boxSizing: 'border-box',
  overflow: 'hidden',
  backgroundColor: '#0D0F12',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  fontFamily: MONO,
  fontSize: 12,
  color: '#E8EAED',
};
const panel: CSSProperties = { background: '#15181D', border: '1px solid #262B33', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column' };
const corner = (pos: CSSProperties): CSSProperties => ({ position: 'absolute', width: 14, height: 14, ...pos });

/** `edition`: the piece number, assigned at payment. The web preview shows the placeholder. */
type Props = { stats: WrappedStats; handle: string; edition?: number };

const userName = (handle: string) => handle || 'tú';
const hasExport = (s: WrappedStats) => s.source === 'claude-ai';

export function PackFront({ stats, handle, edition = EDITION_PLACEHOLDER }: Props) {
  // Same order for both services: work → volume → chats/sessions → tokens. Cost and energy
  // go on the back as estimates ("costo a precio de API", never "gasto").
  const facts = [
    { k: '// claude trabajó para ti', v: fmtHours(stats.workHours) },
    hasExport(stats)
      ? { k: '// palabras', v: fmtCompact(stats.words.total) }
      : { k: '// líneas de código', v: fmtCompact(stats.codeLines) },
    { k: `// ${SOURCES[stats.source].chats}`, v: fmtInt(stats.chats) },
    { k: `// tokens${stats.tokens.isEstimate ? ' (est.)' : ''}`, v: fmtTokens(stats.tokens.total, stats.tokens.isEstimate), lime: true },
  ];
  return (
    <div style={{ ...sheet, backgroundImage: 'radial-gradient(#262B33 1px, transparent 1px)', backgroundSize: '12px 12px', padding: '74px 41px 41px 41px' }}>
      <div style={{ fontWeight: 700, letterSpacing: 1, color: '#F4F5F7', borderBottom: '1px solid #262B33', paddingBottom: 6 }}>{SOURCES[stats.source].packLine}</div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, lineHeight: 0.95, letterSpacing: -2, color: '#F4F5F7', textAlign: 'center', whiteSpace: 'nowrap' }}>
          {SOURCES[stats.source].title} Wrapped
          <br />
          <span style={{ color: '#C6FF3D' }}>{stats.year}</span>
        </h1>
        <div aria-hidden style={{ alignSelf: 'stretch', height: 5, background: '#C6FF3D', margin: '0 -41px' }} />
        <p style={{ margin: 0, color: '#8A93A0' }}>
          <span style={{ color: '#C6FF3D' }}>$</span> wrapped --user {userName(handle)} --year {stats.year}
        </p>
      </div>

      <div style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
        <div style={{ flex: '0 0 245px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 8, padding: 8, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.16)' }}>
          <div style={{ position: 'relative', height: 151, borderRadius: 8, border: '1px dashed #4A5260', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, background: 'linear-gradient(160deg, rgba(198,255,61,0.06), rgba(255,255,255,0))' }}>
            <div aria-hidden style={corner({ top: 7, left: 7, borderTop: '2px solid #C6FF3D', borderLeft: '2px solid #C6FF3D' })} />
            <div aria-hidden style={corner({ top: 7, right: 7, borderTop: '2px solid #C6FF3D', borderRight: '2px solid #C6FF3D' })} />
            <div aria-hidden style={corner({ bottom: 7, left: 7, borderBottom: '2px solid #C6FF3D', borderLeft: '2px solid #C6FF3D' })} />
            <div aria-hidden style={corner({ bottom: 7, right: 7, borderBottom: '2px solid #C6FF3D', borderRight: '2px solid #C6FF3D' })} />
            <span style={{ color: '#C6FF3D' }}>SLOT_01 · figura</span>
            <span style={{ color: '#8A93A0' }}>60 × 40 mm</span>
          </div>
          <div style={{ height: 44, boxSizing: 'border-box', borderRadius: 8, border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '0 12px' }}>
            <span style={{ fontWeight: 700, letterSpacing: 0.5, color: '#8A93A0', whiteSpace: 'nowrap' }}>EDICIÓN LIMITADA</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 24, color: '#C6FF3D', whiteSpace: 'nowrap' }}>
              {edition > 0 ? padEdition(edition) : edition}/{EDITION_SIZE}
            </span>
          </div>
        </div>

        <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {facts.map((f) => (
            <div key={f.k} style={{ borderTop: '1px solid #262B33', paddingTop: 4, display: 'flex', flexDirection: 'column' }}>
              <span style={{ color: '#8A93A0' }}>{f.k}</span>
              <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, lineHeight: 1.05, color: f.lime ? '#C6FF3D' : '#F4F5F7' }}>{f.v}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...panel, gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#F4F5F7', fontWeight: 700 }}>gráfica de actividad</span>
          <span style={{ color: '#8A93A0' }}>
            {fmtInt(stats.activeDays)} días activo · racha {days(stats.streak)}
          </span>
        </div>
        <ContribGraph daily={stats.daily} year={stats.year} cell={7} gap={2} />
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8A93A0' }}>
          <span>ene</span><span>abr</span><span>jul</span><span>oct</span><span>dic</span>
        </div>
      </div>

      <div style={{ border: '1px solid #C6FF3D', borderRadius: 10, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(198,255,61,0.05)' }}>
        <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ alignSelf: 'flex-start', background: '#C6FF3D', color: '#0D0F12', fontWeight: 700, padding: '1px 6px', borderRadius: 3 }}>ARQUETIPO</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18, color: '#F4F5F7' }}>{stats.archetype.name}</span>
        </div>
        <span style={{ flex: '1 1 auto', lineHeight: 1.4, color: '#B8BFC9', borderLeft: '1px solid #262B33', paddingLeft: 12 }}>{stats.archetype.description}</span>
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#C6FF3D', color: '#0D0F12', borderRadius: 8, padding: '7px 12px' }}>
        <span style={{ fontWeight: 700 }}>{SITE_URL}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18 }}>{stats.year}</span>
      </div>
      <p style={{ margin: 0, textAlign: 'center', color: '#8A93A0' }}>
        {hasExport(stats) ? 'Hecho con tu export de claude.ai' : 'Hecho con tus sesiones de Claude Code'} · No afiliado a Anthropic
      </p>
    </div>
  );
}

const BARCODE = [3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 4, 1, 1, 3, 2, 1, 2, 1, 4, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3];

export function PackBack({ stats, handle, edition = EDITION_PLACEHOLDER }: Props) {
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

  return (
    <div style={{ ...sheet, padding: '80px 41px 41px 41px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid #262B33', paddingBottom: 6 }}>
        <h1 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#F4F5F7' }}>
          <span style={{ color: '#C6FF3D' }}>$</span> cat wrapped_{stats.year}.json
        </h1>
        <span style={{ color: '#8A93A0' }}>user: {userName(handle)}</span>
      </div>

      <div style={{ ...panel, gap: 5 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#F4F5F7', fontWeight: 700 }}>activity[día][hora]</span>
          <span style={{ color: '#8A93A0' }}>{peak}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {stats.hourWeekday.map((row, d) => (
            <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <span style={{ width: 30, lineHeight: '10px', color: '#8A93A0' }}>{WEEKDAYS_SHORT[d]}</span>
              {row.map((v, h) => (
                <div key={h} style={{ flex: 1, height: 10, borderRadius: 1, background: hourLevel(v) }} />
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8A93A0', paddingLeft: 32 }}>
          <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        <div style={{ ...panel, gap: 6 }}>
          <span style={{ color: '#F4F5F7', fontWeight: 700 }}>tokens.split</span>
          <div style={{ display: 'flex', height: 10, borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: `${humanPct}%`, background: '#F4F5F7' }} />
            <div style={{ width: `${100 - humanPct}%`, background: '#C6FF3D' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>tú {fmtCompact(stats.words.human)}</span>
            <span style={{ color: '#C6FF3D' }}>IA {fmtCompact(stats.words.assistant)}</span>
          </div>
          <span style={{ color: '#8A93A0' }}>palabras · ratio {stats.words.ratio}×</span>
        </div>
        <div style={{ ...panel, gap: 3 }}>
          <span style={{ color: '#F4F5F7', fontWeight: 700 }}>
            tools.top <span style={{ color: '#8A93A0', fontWeight: 400 }}>{fmtInt(stats.tools.total)}</span>
          </span>
          {stats.tools.top.length === 0 && <span style={{ color: '#8A93A0' }}>sin herramientas este año</span>}
          {stats.tools.top.slice(0, 5).map((t) => (
            <div key={t.category} style={{ display: 'flex', alignItems: 'center', gap: 6, lineHeight: '15px' }}>
              <span style={{ width: 64 }}>{t.label}</span>
              <div style={{ flex: 1, height: 6, background: '#1F242B', borderRadius: 2 }}>
                <div style={{ height: '100%', borderRadius: 2, background: '#C6FF3D', width: `${topMax ? Math.round((t.calls / topMax) * 100) : 0}%` }} />
              </div>
              <span style={{ width: 28, textAlign: 'right', color: '#8A93A0' }}>{fmtInt(t.calls)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '5px 8px' }}>
        {list.map((s) => (
          <div key={s.k} style={{ background: '#15181D', border: '1px solid #262B33', borderRadius: 8, padding: '4px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#8A93A0' }}>{s.k}</span>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 18, lineHeight: 1.2, color: '#F4F5F7', whiteSpace: 'nowrap' }}>{s.v}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: '1 1 auto' }} />

      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: '1 1 auto', border: '1px dashed #4A5260', borderRadius: 8, padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 2, lineHeight: 1.35 }}>
          {/* The method note replaces the old WARN joke: as its own line it didn't fit. */}
          <span style={{ color: '#B8BFC9', lineHeight: 1.3 }}>
            {hasExport(stats)
              ? 'est. = estimado: tokens por largo del texto, costo a precio de API, energía con promedio de referencia. No son datos de Anthropic.'
              : 'est. = estimado: costo a precio de API, energía con promedio de referencia. Los tokens son reales. No son datos de Anthropic.'}
          </span>
        </div>
        <div style={{ flex: '0 0 140px', background: '#F4F5F7', borderRadius: 6, padding: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <div role="img" aria-label="Código de barras" style={{ display: 'flex', alignItems: 'stretch', height: 30, gap: 1 }}>
            {BARCODE.map((w, i) => (
              <div key={i} style={{ width: Math.max(1, Math.round(w * 0.7)), background: i % 2 === 0 ? '#0D0F12' : 'transparent' }} />
            ))}
          </div>
          <span style={{ color: '#0D0F12' }}>{code}</span>
        </div>
      </div>
      <p style={{ margin: 0, textAlign: 'center', lineHeight: 1.35, color: '#8A93A0' }}>
        {hasExport(stats) ? 'Calculado de tu export de claude.ai en tu navegador' : 'Calculado en tu compu con tus sesiones de Claude Code'}
        <br />
        No afiliado a Anthropic
      </p>
    </div>
  );
}
