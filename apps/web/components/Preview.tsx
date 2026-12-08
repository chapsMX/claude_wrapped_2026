import { YEAR } from '@/lib/site';
import type { Source } from '@cwrapped/core';
import { LEVELS, MONTHS_SHORT, leadingBlanks } from '@/lib/format';
import { ContribGraph } from './ContribGraph';
import { Scaled } from './Scaled';

const CELL = 12;
const GAP = 3;
const COLS = 53;
const GRAPH_W = COLS * (CELL + GAP) - GAP;
const GRAPH_H = 7 * (CELL + GAP) - GAP;
const AXIS_H = 20;

/** Deterministic sample year: same picture on server and client. */
function sampleDaily(seed: number): number[] {
  let s = seed;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const days = 365;
  const lead = leadingBlanks(YEAR);
  return Array.from({ length: days }, (_, i) => {
    const weekday = (lead + i) % 7; // 0 = lunes
    const ramp = 0.35 + (i / days) * 0.65; // más uso conforme avanza el año
    const weekend = weekday >= 5 ? 0.45 : 1;
    const r = rand();
    if (r < 0.22 * (2 - ramp)) return 0;
    return Math.round(rand() * 42 * ramp * weekend);
  });
}

type Item = { value: string; label: string };

const SAMPLE: Record<Source, { seed: number; items: Item[] }> = {
  'claude-ai': {
    seed: 7,
    items: [
      { value: '412', label: 'chats' },
      { value: '128 h', label: 'con Claude' },
      { value: '23 días', label: 'racha' },
      { value: '3.4M', label: 'tokens' },
    ],
  },
  'claude-code': {
    seed: 13,
    items: [
      { value: '286', label: 'sesiones' },
      { value: '42K', label: 'líneas' },
      { value: '~$884', label: 'USD en API' },
      { value: '86M', label: 'tokens' },
    ],
  },
};

/** Monday-first week column where each month starts, for the axis. */
function monthCols(): number[] {
  const lead = leadingBlanks(YEAR);
  return MONTHS_SHORT.map((_, m) => {
    const doy = Math.round((Date.UTC(YEAR, m, 1) - Date.UTC(YEAR, 0, 1)) / 86400000);
    return Math.floor((lead + doy) / 7);
  });
}

export function Preview({ source }: { source: Source }) {
  const { seed, items } = SAMPLE[source];
  const daily = sampleDaily(seed);
  const cols = monthCols();
  return (
    <section className="preview" aria-label="Ejemplo de lo que recibes">
      <div className="preview-grid">
        <div className="preview-graph">
          <Scaled width={GRAPH_W} height={GRAPH_H + AXIS_H}>
            <div style={{ position: 'relative', height: AXIS_H }}>
              {cols.map((c, m) => (
                <span key={m} className="preview-month" style={{ left: c * (CELL + GAP) }}>
                  {MONTHS_SHORT[m]}
                </span>
              ))}
            </div>
            <ContribGraph daily={daily} year={YEAR} cell={CELL} gap={GAP} />
          </Scaled>
          <div className="preview-bottom">
            <p className="preview-foot">Datos de ejemplo. Los tuyos se calculan en tu navegador con tu propia exportación.</p>
            <div className="preview-legend" aria-hidden>
            menos
            {LEVELS.map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
            más
            </div>
          </div>
        </div>
        <ul className="preview-stats">
          {items.map((it) => (
            <li key={it.label}>
              <span className="pv-value">{it.value}</span>
              <span className="pv-label">{it.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
