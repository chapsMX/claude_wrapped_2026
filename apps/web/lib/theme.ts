/**
 * Visual themes. `claro` (cream and orange) is active: black and lime got lost on
 * paper. `oscuro` (black and lime) stays as a backup with the same layout; switch
 * with ACTIVE_THEME or NEXT_PUBLIC_THEME. There is no selector in the UI.
 *
 * The packaging, the print PDF, the share card, the OG image and the site all
 * read their colors from here (the site through CSS variables, see cssVars).
 */
export type ThemeName = 'claro' | 'oscuro';

export interface Theme {
  /** Background of the pack, the card and the site. */
  page: string;
  /** Inner panels (graphs, stats, archetype, blister). */
  panel: string;
  /** Borders and dividers (1 px). */
  line: string;
  /** Main text and big numbers. */
  ink: string;
  /** Paragraph text (archetype description, WARN). */
  soft: string;
  /** Labels and secondary text (AA ≥ 4.5:1 on page). */
  dim: string;
  /** Year, title rule, tokens figure, chips, edition box, bars, `$`. */
  accent: string;
  /** URL strip, "tú" bar in tokens.split. */
  brown: string;
  /** Text on accent and brown. */
  cream: string;
  /** Track behind the tool bars. */
  barTrack: string;
  /** Dashed euroslot outline (die-cut guide). */
  euroslot: string;
  /** Contribution / heatmap levels: 0, low, mid, high, max. */
  levels: readonly [string, string, string, string, string];
  /** Barcode box and bars. */
  codeBg: string;
  codeInk: string;
  /** Blister panel fill around the figure slot. */
  blister: string;
  /** Dot grid behind the site (null = plain background). */
  dots: string | null;
  /** Site only: small accent-colored text (links, tabs) dark enough for AA; error text; tints; shadows. */
  accentText: string;
  warn: string;
  /** Analysis terminal: the ✗ on a failed step. */
  fail: string;
  accentTint: string;
  accentTintStrong: string;
  shadow: string;
  backdrop: string;
}

export const themes: Record<ThemeName, Theme> = {
  claro: {
    page: '#F5EEE2',
    panel: '#FFFBF4',
    line: '#E2D5C1',
    ink: '#2B2118',
    soft: '#4A3D31',
    // The handoff's #7F6C5A gave 4.34:1 on page; darkened to pass AA (5.0:1).
    dim: '#76624F',
    accent: '#D9601F',
    brown: '#4A3324',
    cream: '#FFF7EE',
    barTrack: '#EFE4D3',
    euroslot: '#9C8A76',
    levels: ['#EDE3D3', '#F5CBA7', '#EE9F66', '#DE7230', '#A9481A'],
    codeBg: '#FFFFFF',
    codeInk: '#4A3324',
    blister: 'rgba(255,255,255,0.45)',
    dots: null,
    accentText: '#A9481A',
    warn: '#B3261E',
    fail: '#A9481A',
    accentTint: 'rgba(217,96,31,0.06)',
    accentTintStrong: 'rgba(217,96,31,0.10)',
    shadow: 'rgba(74,51,36,0.18)',
    backdrop: 'rgba(43,33,24,0.45)',
  },
  oscuro: {
    page: '#0D0F12',
    panel: '#15181D',
    line: '#262B33',
    ink: '#F4F5F7',
    soft: '#B8BFC9',
    dim: '#8A93A0',
    accent: '#C6FF3D',
    brown: '#E8EAED',
    cream: '#0D0F12',
    barTrack: '#1F242B',
    euroslot: '#4A5260',
    levels: ['#1B1F25', '#2F4A12', '#5C8A1A', '#94CC2A', '#C6FF3D'],
    codeBg: '#F4F5F7',
    codeInk: '#0D0F12',
    blister: 'rgba(255,255,255,0.04)',
    dots: '#262B33',
    accentText: '#C6FF3D',
    warn: '#FFB547',
    fail: '#FF6B5B',
    accentTint: 'rgba(198,255,61,0.05)',
    accentTintStrong: 'rgba(198,255,61,0.08)',
    shadow: 'rgba(0,0,0,0.5)',
    backdrop: 'rgba(0,0,0,0.7)',
  },
};

export const ACTIVE_THEME: ThemeName = process.env.NEXT_PUBLIC_THEME === 'oscuro' ? 'oscuro' : 'claro';

/** The active theme's tokens. */
export const T: Theme = themes[ACTIVE_THEME];

/** CSS custom properties for the site (set on <html>, read by globals.css). */
export function cssVars(t: Theme = T): Record<string, string> {
  return {
    '--page': t.page,
    '--panel': t.panel,
    '--line': t.line,
    '--ink': t.ink,
    '--soft': t.soft,
    '--dim': t.dim,
    '--accent': t.accent,
    '--on-accent': t.cream,
    '--accent-text': t.accentText,
    '--brown': t.brown,
    '--track': t.barTrack,
    '--dashed': t.euroslot,
    '--dot': t.dots ?? 'transparent',
    '--warn': t.warn,
    '--fail': t.fail,
    '--accent-tint': t.accentTint,
    '--accent-tint-strong': t.accentTintStrong,
    '--shadow': t.shadow,
    '--backdrop': t.backdrop,
  };
}
