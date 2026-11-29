import path from 'node:path';
import type { NextConfig } from 'next';

// Test-only pages (`page.e2e.tsx`, see app/e2e-crash) are pages only in the e2e build, which sets
// E2E_FIXTURES (e2e/env.mjs). In every other build the file is not a route at all.
const pageExtensions = ['tsx', 'ts', 'jsx', 'js'];
if (process.env.E2E_FIXTURES === '1') pageExtensions.push('e2e.tsx');

const config: NextConfig = {
  pageExtensions,
  trailingSlash: true, // the addresses the first site used: /facts/, /method/
  poweredByHeader: false,
  transpilePackages: ['@whylikedis/content', '@whylikedis/games'], // shared with the app, as TypeScript source
  turbopack: { root: path.join(__dirname, '../..') }, // the workspace root, where the lockfile is
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // No search indexing until both founders approve the content.
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
};

export default config;
