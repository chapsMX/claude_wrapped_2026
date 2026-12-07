/**
 * Archetype = what the person mostly does with Claude, read from the tools
 * Claude used for them and when/how they talk to it.
 *
 * Order of decision:
 * 1. Búho: a large share of messages sent between 00:00 and 05:59.
 * 2. Conversador: few tool calls per answer (mostly plain conversation).
 * 3. Otherwise the tool category with the highest weighted score. Code tools
 *    are weighted down because almost everyone who uses tools uses them, and a
 *    specific signal (3D, browser, design) says more about a person.
 *
 * Thresholds and weights are a first calibration from one real export; tune
 * them in this file once more exports are available.
 */
import type { Aggregate, Archetype, ArchetypeId, ToolCategory } from './types.ts';
import { categoryTotals } from './tools.ts';

export const BUHO_NIGHT_SHARE = 0.25;
export const CONVERSADOR_TOOLS_PER_ANSWER = 0.3;

const WEIGHTS: Partial<Record<ToolCategory, number>> = {
  '3d': 1.2,
  browser: 1.2,
  design: 1.0,
  docs: 1.0,
  web: 0.8,
  dev: 0.5,
};

const BY_CATEGORY: Partial<Record<ToolCategory, ArchetypeId>> = {
  '3d': 'escultor',
  browser: 'navegante',
  design: 'disenador',
  docs: 'escritor',
  web: 'investigador',
  dev: 'dev',
};

const NAMES: Record<ArchetypeId, string> = {
  escultor: 'El Escultor 3D',
  dev: 'El Dev',
  investigador: 'El Investigador',
  navegante: 'El Navegante',
  escritor: 'El Escritor',
  disenador: 'El Diseñador',
  buho: 'El Búho',
  conversador: 'El Conversador',
};

const fmt = (n: number) => n.toLocaleString('en-US');

function describe(id: ArchetypeId, agg: Aggregate, totals: Record<ToolCategory, number>): string {
  const pctNight = Math.round((agg.nightMessages / Math.max(1, agg.messagesHuman)) * 100);
  switch (id) {
    case 'escultor':
      return `${fmt(totals['3d'])} llamadas a herramientas 3D: tu herramienta #1 fuera del código.`;
    case 'dev':
      return `${fmt(totals.dev)} llamadas a herramientas de código. Tu IA vive en la terminal contigo.`;
    case 'investigador':
      return `${fmt(totals.web)} búsquedas y lecturas web. Nada se te queda sin investigar.`;
    case 'navegante':
      return `${fmt(totals.browser)} acciones en el navegador. Pones a tu IA a recorrer la web por ti.`;
    case 'escritor':
      return `${fmt(totals.docs)} ediciones de documentos. Tu IA escribe contigo.`;
    case 'disenador':
      return `${fmt(totals.design)} piezas visuales y artifacts. Piensas en pantallas, no en párrafos.`;
    case 'buho':
      return `${pctNight}% de tus mensajes salieron entre la medianoche y las 6 am.`;
    case 'conversador':
      return `${fmt(agg.messagesHuman)} mensajes y casi ninguna herramienta: lo tuyo es platicar.`;
  }
}

export function pickArchetype(agg: Aggregate): Archetype {
  const totals = categoryTotals(agg.toolCalls);
  const toolTotal = Object.values(totals).reduce((a, b) => a + b, 0);
  let id: ArchetypeId;

  if (agg.messagesHuman > 0 && agg.nightMessages / agg.messagesHuman >= BUHO_NIGHT_SHARE) {
    id = 'buho';
  } else if (toolTotal / Math.max(1, agg.messagesAssistant) < CONVERSADOR_TOOLS_PER_ANSWER) {
    id = 'conversador';
  } else {
    let best: ToolCategory = 'dev';
    let bestScore = -1;
    for (const [cat, weight] of Object.entries(WEIGHTS) as [ToolCategory, number][]) {
      const score = totals[cat] * weight;
      if (score > bestScore) {
        best = cat;
        bestScore = score;
      }
    }
    id = BY_CATEGORY[best] ?? 'dev';
  }

  return { id, name: NAMES[id], description: describe(id, agg, totals) };
}
