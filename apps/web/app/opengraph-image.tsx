import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { LEVELS } from '@/lib/format';
import { BASE_URL, OG_ALT } from '@/lib/seo';
import { T } from '@/lib/theme';

export const alt = OG_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Active theme (no Claude logo here, see CLAUDE.md).
const BG = T.page;
const ACCENT = T.accent;
const TEXT = T.ink;
const MUTED = T.dim;

const WEEKS = 52;
const CELL = 16;
const GAP = 4;

/** Fixed decorative pattern (seeded), not anyone's data. Busier toward the end of the year. */
function pattern(): number[][] {
  let seed = 2026;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  return Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const r = rnd() + (w / WEEKS) * 0.35 - (d === 0 || d === 6 ? 0.2 : 0);
      return r < 0.35 ? 0 : r < 0.6 ? 1 : r < 0.8 ? 2 : r < 0.98 ? 3 : 4;
    }),
  );
}

function font(file: string) {
  return readFile(join(process.cwd(), 'assets/fonts', file));
}

export default async function Image() {
  const [grotesk, groteskMedium, mono] = await Promise.all([
    font('SpaceGrotesk-Bold.ttf'),
    font('SpaceGrotesk-Medium.ttf'),
    font('JetBrainsMono-Regular.ttf'),
  ]);
  const host = new URL(BASE_URL).host.replace(/^www\./, '');
  const weeks = pattern();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          padding: 64,
          background: BG,
          ...(T.dots ? { backgroundImage: `radial-gradient(${T.dots} 1.5px, transparent 1.5px)`, backgroundSize: '24px 24px' } : {}),
          fontFamily: 'Space Grotesk',
          color: TEXT,
        }}
      >
        <div style={{ display: 'flex', fontSize: 96, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>
          <span>Claude Wrapped&nbsp;</span>
          <span style={{ color: ACCENT }}>2026</span>
        </div>
        <div style={{ display: 'flex', marginTop: 20, fontSize: 38, fontWeight: 500, color: TEXT, opacity: 0.85 }}>
          Tu año con Claude, en una tarjeta
        </div>

        <div style={{ display: 'flex', gap: GAP, marginTop: 56 }}>
          {weeks.map((days, w) => (
            <div key={w} style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
              {days.map((lvl, d) => (
                <div key={d} style={{ width: CELL, height: CELL, borderRadius: 3, background: LEVELS[lvl] }} />
              ))}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flex: 1 }} />
        <div style={{ display: 'flex', height: 5, background: ACCENT, marginBottom: 22 }} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'JetBrains Mono',
            fontSize: 24,
            color: MUTED,
          }}
        >
          <span style={{ color: TEXT }}>{host}</span>
          <span>No afiliado a Anthropic</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Space Grotesk', data: grotesk, weight: 700, style: 'normal' },
        { name: 'Space Grotesk', data: groteskMedium, weight: 500, style: 'normal' },
        { name: 'JetBrains Mono', data: mono, weight: 400, style: 'normal' },
      ],
    },
  );
}
