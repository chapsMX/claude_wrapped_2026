import type { Metadata } from 'next';
import { SITE_URL } from './site';

/** Base URL for metadata, OG images, sitemap. Set NEXT_PUBLIC_SITE_URL per environment. */
export const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL).replace(/\/+$/, '');

export const SITE_NAME = 'Claude Wrapped 2026';
export const HOME_TITLE = 'Claude Wrapped 2026 · Tu año con Claude';
export const DESCRIPTION =
  'Tu resumen anual con Claude: horas de trabajo, palabras, líneas de código, tokens y tu arquetipo. Gratis, privado y procesado en tu navegador.';
export const LONG_DESCRIPTION =
  'Claude Wrapped es el resumen anual personalizado de tu trabajo y conversaciones con Claude. Mira de forma gráfica tus horas de trabajo, palabras, líneas de código, tokens y más.';
/**
 * Version of the share image. Raise it whenever the OG/Twitter image design changes:
 * X and LinkedIn cache the image by URL, so a new ?v= makes them fetch the new one.
 */
export const OG_VERSION = 2;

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

export const CODE_TITLE = 'Claude Code';
export const CODE_DESCRIPTION =
  'Tu Wrapped de Claude Code: horas de trabajo, líneas de código, sesiones, tokens reales y tu arquetipo. Procesado en tu navegador; tu código no sale de tu compu.';

/**
 * Per-page metadata. A page's `openGraph`/`twitter` replace the layout's, so the
 * shared fields and the image (app/opengraph-image, app/twitter-image) are set here.
 */
export function pageMetadata(path: string, title: string | null, description: string): Metadata {
  const full = title ? `${title} · ${SITE_NAME}` : HOME_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'es_MX',
      siteName: SITE_NAME,
      url: path,
      title: full,
      description,
      images: [{ url: `/opengraph-image?v=${OG_VERSION}`, width: 1200, height: 630, alt: OG_ALT, type: 'image/png' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: full,
      description,
      images: [{ url: `/twitter-image?v=${OG_VERSION}`, width: 1200, height: 630, alt: OG_ALT, type: 'image/png' }],
      // TODO: creator: '@…' cuando Chaps pase su @ de X.
    },
  };
}
