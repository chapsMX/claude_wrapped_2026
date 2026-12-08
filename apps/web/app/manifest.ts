import type { MetadataRoute } from 'next';
import { DESCRIPTION, SITE_NAME } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'Wrapped 2026',
    description: DESCRIPTION,
    start_url: '/claude-ai',
    display: 'standalone',
    background_color: '#0D0F12',
    theme_color: '#0D0F12',
    lang: 'es-MX',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
