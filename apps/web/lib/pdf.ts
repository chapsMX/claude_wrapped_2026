/**
 * Order PDF: two letter pages (front and back print sheets), rendered from the same
 * React components as the web preview, printed to vector PDF by headless Chromium.
 * Server only.
 */
import { createElement } from 'react';
import type { Source } from '@cwrapped/core';
import { PrintSheet, type PrintInfo } from '@/components/PrintSheet';
import { EDITION_SIZE, padEdition } from './site';

export const PRODUCT_PREFIX: Record<Source, string> = { 'claude-ai': 'cai', 'claude-code': 'cc' };
export const PRODUCT_LABEL: Record<Source, string> = { 'claude-ai': 'CLAUDE.AI', 'claude-code': 'CLAUDE CODE' };

/** cai-042-de-750_pedido-1234.pdf */
export function pdfFileName(source: Source, edition: number, orderNumber: string): string {
  return `${PRODUCT_PREFIX[source]}-${padEdition(edition)}-de-${EDITION_SIZE}_pedido-${orderNumber}.pdf`;
}

const FONTS =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@500;700&display=block';

/** The print sheets as one HTML page (what Chromium turns into the PDF). */
export async function printHtml(info: PrintInfo): Promise<string> {
  // Loaded lazily: only this server code path needs it.
  const { renderToStaticMarkup } = await import('react-dom/server');
  const body = renderToStaticMarkup(
    createElement('div', null, createElement(PrintSheet, { side: 'front', info }), createElement(PrintSheet, { side: 'back', info })),
  );
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONTS}">
<style>
:root{--mono:'JetBrains Mono',ui-monospace,monospace;--display:'Space Grotesk',system-ui,sans-serif}
@page{size:8.5in 11in;margin:0}
html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
*{box-sizing:border-box}
</style></head><body>${body}</body></html>`;
}

async function launch() {
  const puppeteer = (await import('puppeteer-core')).default;
  if (process.env.VERCEL) {
    const chromium = (await import('@sparticuz/chromium')).default;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: 'shell' }),
      executablePath: await chromium.executablePath(),
      headless: 'shell',
    });
  }
  // Local: the installed Chrome (override with CHROME_PATH).
  return puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });
}

export async function renderOrderPdf(info: PrintInfo): Promise<Uint8Array> {
  const html = await printHtml(info);
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056 });
    await page.setContent(html, { waitUntil: 'load', timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ width: '8.5in', height: '11in', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    return new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
