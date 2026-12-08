import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@cwrapped/core'],
  poweredByHeader: false,
  // Headless Chromium for the order PDF: loaded from node_modules at runtime, never bundled.
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
  outputFileTracingIncludes: {
    '/api/shopify/orders-paid': ['../../node_modules/@sparticuz/chromium/bin/**'],
  },
  // claude.ai is the main Wrapped. The browser keeps a #d= fragment across the redirect.
  async redirects() {
    return [{ source: '/', destination: '/claude-ai', permanent: false }];
  },
};

export default config;
