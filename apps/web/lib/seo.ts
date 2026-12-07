import { SITE_URL } from './site';

/** Base URL for metadata, OG images, sitemap. Set NEXT_PUBLIC_SITE_URL per environment. */
export const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL).replace(/\/+$/, '');

export const SITE_NAME = 'Claude Wrapped 2026';
export const HOME_TITLE = 'Claude Wrapped 2026 · Tu año con Claude';
export const DESCRIPTION =
  'Tu resumen anual con Claude: horas de trabajo, palabras, líneas de código, tokens y tu arquetipo. Gratis, privado y procesado en tu navegador.';
export const LONG_DESCRIPTION =
  'Claude Wrapped es el resumen anual personalizado de tu trabajo y conversaciones con Claude. Mira de forma gráfica tus horas de trabajo, palabras, líneas de código, tokens y más.';
export const OG_ALT = 'Claude Wrapped 2026: tu año con Claude';

export const KEYWORDS = [
  'claude wrapped',
  'claude wrapped 2026',
  'resumen anual claude',
  'estadísticas de claude',
  'uso de claude',
  'claude code',
  'claude ai',
  'wrapped ia',
  'año con claude',
  'tokens claude',
  'resumen de ia 2026',
  'wrapped 2026',
];
