import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import { BASE_URL, DESCRIPTION, HOME_TITLE, KEYWORDS, LONG_DESCRIPTION, SITE_NAME } from '@/lib/seo';
import Script from 'next/script';
import { GA_ID, GA_INIT_SCRIPT } from '@/lib/analytics';
import { PageViews } from '@/components/PageViews';
import { VercelAnalytics } from '@/components/VercelAnalytics';
import { HASH_STASH_SCRIPT } from '@/lib/cliHash';
import { ACTIVE_THEME, cssVars, T } from '@/lib/theme';
import type { CSSProperties } from 'react';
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
    url: '/claude-ai',
    title: HOME_TITLE,
    description: LONG_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: LONG_DESCRIPTION,
    // TODO: creator: '@…' cuando Chaps pase su @ de X.
  },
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
  themeColor: T.page,
  colorScheme: ACTIVE_THEME === 'claro' ? 'light' : 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${mono.variable} ${display.variable}`} style={cssVars() as CSSProperties}>
      <body>
        {children}
        {/* Before anything else (GA included): move the CLI's #d= payload out of the URL. */}
        <Script id="cw-hash" strategy="beforeInteractive">
          {HASH_STASH_SCRIPT}
        </Script>
        {GA_ID && (
          <>
            <Script id="ga-init" strategy="afterInteractive">
              {GA_INIT_SCRIPT}
            </Script>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          </>
        )}
        <PageViews />
        <VercelAnalytics />
      </body>
    </html>
  );
}
