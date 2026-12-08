import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@cwrapped/core'],
  poweredByHeader: false,
  // claude.ai is the main Wrapped. The browser keeps a #d= fragment across the redirect.
  async redirects() {
    return [{ source: '/', destination: '/claude-ai', permanent: false }];
  },
};

export default config;
