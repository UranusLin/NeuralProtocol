import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@neural-protocol/game-engine'],
  experimental: {
    turbo: {},
  },
};

export default config;
