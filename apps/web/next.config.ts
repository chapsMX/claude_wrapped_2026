import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@cwrapped/core'],
  poweredByHeader: false,
};

export default config;
