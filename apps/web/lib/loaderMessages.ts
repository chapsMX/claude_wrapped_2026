/**
 * Lines of the analysis terminal (AnalysisTerminal.tsx). Edit phrases here; the
 * component doesn't change.
 *
 * - `{name}` placeholders are filled from WrappedStats (see `loaderValues`). A
 *   variant whose placeholders don't all have a value (no peak hour, a 1-day
 *   streak…) is skipped; if none is left, `fallback` (no numbers) is shown.
 * - `**text**` is the accent + bold; `` `text` `` is code.
 * - Decorative lines are jokes: they never carry a number.
 * - Numbers are shown on screen only: never sent to analytics or a server.
 */
import type { Source, WrappedStats } from '@cwrapped/core';
import type { RejectReason } from './analytics';
import type { WorkerPhase } from './zip.worker';
import { fmtHour, fmtInt } from './format';

/** Steps of the analysis, in order. `derived` = deriveStats() is done. */
export type LoaderPhase = WorkerPhase | 'derived';
export const PHASE_ORDER: LoaderPhase[] = ['reading', 'parsing', 'aggregated', 'derived'];

export type LoaderLine = {
  /** The line can't be shown before this step has happened. */
  phase: LoaderPhase;
  /** A joke: never states a real number. */
  decorative?: boolean;
  variants: string[];
  /** Shown when no variant can be filled. Never with numbers. */
  fallback?: string;
};

const ARCHETYPE: LoaderLine = { phase: 'derived', variants: ['Eres… **{arquetipo}**'] };

export const LOADER_LINES: Record<Source, LoaderLine[]> = {
  'claude-ai': [
    { phase: 'reading', variants: ['Abriendo tu export… sin leer tus chats, palabra 🤞', 'Desempacando tu ZIP con mucho cuidado 📦'] },
    { phase: 'derived', variants: ['Encontramos {chats} chats. Qué platicador 👀', '{chats} conversaciones. Tú y Claude tienen historia 💬'] },
    { phase: 'derived', variants: ['Contando palabras… {palabras} y subiendo', '{palabras} palabras entre los dos. Eso es una novela 📚'] },
    {
      phase: 'derived',
      variants: [
        'Midiendo quién habló más… Claude, por {ratio}× 🗣️',
        'Claude te respondió {ratio} veces más de lo que escribiste',
        // Only when you wrote as much as Claude or more ({tu_ganas} is empty then).
        '{tu_ganas}Midiendo quién habló más… tú. Eso casi nunca pasa ✍️',
      ],
      fallback: 'Midiendo quién habló más… 🗣️',
    },
    {
      phase: 'derived',
      variants: ['Buscando a qué hora te llega la inspiración… {hora_pico} 🕐', 'Tu hora favorita para platicar: {dia_pico} {a_la_hora}'],
      fallback: 'Buscando a qué hora te llega la inspiración… 🕐',
    },
    {
      phase: 'derived',
      variants: ['Buscando tu racha más larga… {racha} días seguidos 🔥', '{racha} días sin soltar a Claude. Respeto 🔥'],
      fallback: 'Buscando tu racha más larga… 🔥',
    },
    { phase: 'derived', variants: ['Revisando qué herramientas pusiste a trabajar 🛠️', 'Contando búsquedas, archivos y artefactos 🗂️'] },
    { phase: 'derived', decorative: true, variants: ['Estimando tokens con una calculadora muy seria 🧮', 'Pesando tokens en una báscula de cocina ⚖️'] },
    { phase: 'derived', decorative: true, variants: ['Consultando a los astros por tu arquetipo… ✨', 'Leyendo tu aura de usuario… 🔮'] },
    ARCHETYPE,
  ],
  'claude-code': [
    { phase: 'reading', variants: ['Leyendo tus logs… tu código se queda en casa 🏠', 'Abriendo `~/.claude` sin tocar nada 🔍'] },
    { phase: 'derived', variants: ['{sesiones} sesiones encontradas. Alguien no duerme ☕', '{sesiones} sesiones con Claude Code. Eso es dedicación 💻'] },
    { phase: 'derived', variants: ['Contando tokens reales… {tokens}, sin redondear trampas', '{tokens} tokens. Esos sí son de verdad 🎯'] },
    { phase: 'parsing', decorative: true, variants: ['Revisando cuántas veces corriste `npm install` 📦', 'Buscando el `console.log` que olvidaste borrar 🐛'] },
    {
      phase: 'derived',
      variants: ['Contando líneas de código… {lineas} 💻', '{lineas} líneas de código. Tu teclado pide vacaciones ⌨️'],
      fallback: 'Contando líneas de código… 💻',
    },
    {
      phase: 'derived',
      variants: ['Buscando tu sesión más larga… {sesion_larga} mensajes 😮‍💨', 'Tu sesión récord: {sesion_larga} mensajes de ida y vuelta'],
      fallback: 'Buscando tu sesión más larga… 😮‍💨',
    },
    { phase: 'derived', decorative: true, variants: ['Detectando commits a las 3 am 🦉', 'Midiendo tu nivel de cafeína ☕'] },
    {
      phase: 'derived',
      variants: ['Calculando cuánto trabajó Claude por ti… {horas} h ⏱️', 'Claude trabajó {horas} h por ti. Invítale un café ☕'],
      fallback: 'Calculando cuánto trabajó Claude por ti… ⏱️',
    },
    { phase: 'derived', decorative: true, variants: ['Compilando tu arquetipo… 0 warnings, 1 personalidad', 'Corriendo los tests de personalidad… ✓ todos pasan'] },
    ARCHETYPE,
  ],
};

/** Replaces line 1 when the stats come from the CLI (`#d=`): nothing to unzip. */
export const CLI_FIRST_LINE: LoaderLine = {
  phase: 'reading',
  variants: ['Recibiendo tus stats desde la terminal… 📡', 'Tu terminal ya hizo la tarea, nosotros la presentamos ✨'],
};

export const ERROR_LINES: Record<RejectReason, string> = {
  wrong_file: 'Ups, este archivo no parece un export de Claude ✗. Busca `conversations-000.zip` en el correo de tu export.',
  no_2026_data: 'Tu export no tiene chats de 2026 ✗. ¿Seguro que es tu cuenta?',
  parse_error: 'Algo raro pasó leyendo tu archivo ✗. Intenta de nuevo.',
  too_large: 'Este archivo es enorme y tu navegador se rindió ✗. Prueba desde una compu con más memoria.',
  no_logs_found: 'No encontramos logs de Claude Code en esa carpeta ✗. Busca `~/.claude/projects`.',
  invalid_payload: 'El link de la terminal llegó incompleto ✗. Vuelve a correr `npx claude-code-wrapped-2026`.',
};

export const SPINNER = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const oneDecimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

/** Placeholder values, formatted. null = not available, so variants using it are skipped. */
export function loaderValues(s: WrappedStats): Record<string, string | null> {
  const hour = s.peak ? fmtHour(s.peak.hour) : null;
  return {
    chats: s.chats > 0 ? fmtInt(s.chats) : null,
    sesiones: s.chats > 0 ? fmtInt(s.chats) : null,
    palabras: s.words.total > 0 ? fmtInt(s.words.total) : null,
    ratio: s.words.ratio > 1 ? oneDecimal.format(s.words.ratio) : null,
    tu_ganas: s.words.human > 0 && s.words.ratio <= 1 ? '' : null,
    hora_pico: hour,
    dia_pico: s.peak ? (WEEKDAYS[s.peak.weekday] ?? null) : null,
    // "a la 1 pm", "a las 3 pm".
    a_la_hora: s.peak && hour ? `${s.peak.hour % 12 === 1 ? 'a la' : 'a las'} ${hour}` : null,
    racha: s.streak >= 2 ? fmtInt(s.streak) : null,
    tokens: s.tokens.total > 0 ? fmtInt(s.tokens.total) : null,
    lineas: s.codeLines > 0 ? fmtInt(s.codeLines) : null,
    sesion_larga: s.longestChat.messages > 0 ? fmtInt(s.longestChat.messages) : null,
    horas: s.workHours > 0 ? oneDecimal.format(s.workHours) : null,
    arquetipo: s.archetype.name,
  };
}

/** Fills a template; null if any placeholder has no value. */
function fill(template: string, values: Record<string, string | null>): string | null {
  let ok = true;
  const out = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = values[key];
    if (v == null) ok = false;
    return v ?? '';
  });
  return ok ? out : null;
}

/**
 * The text of one line. `pick` (0–1) is drawn once per run, so the variant
 * stays the same while the terminal re-renders.
 */
export function lineText(line: LoaderLine, pick: number, stats: WrappedStats | null): string {
  const needsData = line.variants.some((v) => /\{\w+\}/.test(v));
  const values = stats ? loaderValues(stats) : {};
  const usable = line.variants.map((v) => (needsData ? fill(v, values) : v)).filter((v): v is string => v !== null);
  if (!usable.length) return line.fallback ?? '';
  return usable[Math.floor(pick * usable.length)] ?? usable[0]!;
}
