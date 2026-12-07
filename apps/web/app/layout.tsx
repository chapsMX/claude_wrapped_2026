import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import { BASE_URL, DESCRIPTION, HOME_TITLE, KEYWORDS, LONG_DESCRIPTION, SITE_NAME } from '@/lib/seo';
import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-mono' });
const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-display' });

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: { default: HOME_TITLE, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  keywords: KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: 'Chaps' }],
  creator: 'Chaps',
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: SITE_NAME,
    url: '/',
    title: HOME_TITLE,
    description: LONG_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: LONG_DESCRIPTION,
    // TODO: creator: '@…' cuando Chaps pase su @ de X.
  },
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0D0F12',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${mono.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
