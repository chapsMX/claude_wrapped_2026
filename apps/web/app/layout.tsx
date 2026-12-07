import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-mono' });
const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'Claude Wrapped 2026',
  description: 'Tu año con Claude en una tarjeta. Tus chats nunca salen de tu compu. No afiliado a Anthropic.',
};

export const viewport: Viewport = { themeColor: '#0D0F12', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${mono.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
