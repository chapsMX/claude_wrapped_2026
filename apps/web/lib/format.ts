/**
 * Display formatting only. Every number comes from deriveStats(); nothing here
 * computes a stat, it only turns values into Spanish (Mexico) text.
 */

export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const WEEKDAYS_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

const int = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

export const fmtInt = (n: number) => int.format(n);

/** 424,531 → "424K"; 1,250,000 → "1.2M" (truncated, never rounded up). */
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${oneDecimal.format(Math.floor(n / 100_000) / 10)}M`;
  if (n >= 10_000) return `${int.format(Math.floor(n / 1000))}K`;
  return int.format(n);
}

export const fmtHours = (h: number) => `${oneDecimal.format(h)} h`;

/** API-equivalent spend: "~$100 USD", "~$4.50 USD". */
export function fmtUsd(usd: number, isEstimate: boolean): string {
  const v = usd < 10 ? new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(usd) : int.format(Math.round(usd));
  return `${isEstimate ? '~' : ''}$${v} USD`;
}

/** 9.3 → "9.3 kWh"; 0.04 → "0.04 kWh"; 1234 → "1,234 kWh". */
export function fmtKwh(kwh: number): string {
  if (kwh > 0 && kwh < 0.1) return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(kwh)} kWh`;
  return `${(kwh >= 100 ? int : oneDecimal).format(kwh)} kWh`;
}

export function fmtShortDate(iso: string | null): string {
  if (!iso) return '—';
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[(m ?? 1) - 1]}`;
}

export function fmtSeconds(s: number | null): string {
  if (s === null) return '—';
  if (s < 60) return `${Math.round(s)} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${oneDecimal.format(s / 3600)} h`;
}

/** 13 → "1 pm", 0 → "12 am". */
export function fmtHour(h: number): string {
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

export const fmtMonth = (m: number | undefined) => (m ? (MONTHS[m - 1] ?? '—') : '—');

export const days = (n: number) => `${fmtInt(n)} ${n === 1 ? 'día' : 'días'}`;

export function fmtTokens(total: number, isEstimate: boolean): string {
  return `${isEstimate ? '~' : ''}${fmtCompact(total)}`;
}

/** Contribution-graph level colors, shared by the card and the packaging. */
export const LEVELS = ['#1B1F25', '#2F4A12', '#5C8A1A', '#94CC2A', '#C6FF3D'] as const;
export function dayLevel(v: number): string {
  return v === 0 ? LEVELS[0] : v <= 5 ? LEVELS[1] : v <= 15 ? LEVELS[2] : v <= 30 ? LEVELS[3] : LEVELS[4];
}
export function hourLevel(v: number): string {
  return v === 0 ? LEVELS[0] : v <= 5 ? LEVELS[1] : v <= 15 ? LEVELS[2] : v <= 35 ? LEVELS[3] : LEVELS[4];
}

/** Monday-first padding so Jan 1 lands on its weekday row. */
export function leadingBlanks(year: number): number {
  return (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
}

/** Longest answer: the engine caps each one at an hour, so a capped value reads "1 h+". */
export function fmtMaxResponse(stats: { maxResponseSeconds: number; maxResponseCapped: boolean }): string {
  return stats.maxResponseCapped ? '1 h+' : fmtSeconds(stats.maxResponseSeconds || null);
}
