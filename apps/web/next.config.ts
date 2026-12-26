import type { NextConfig } from 'next';
import { staticSecurityHeaders } from './src/server/security-headers.ts';

const config: NextConfig = {
  poweredByHeader: false,
  // Both would make `next dev` write an AGENTS.md into the repository on every start.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Request body limit of the pages, which take no POST. The API is not behind src/proxy.ts; src/server/body.ts limits it.
    proxyClientMaxBodySize: '64kb',
  },
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: ['@kazuist/contracts', '@kazuist/i18n', '@kazuist/ui'],
  // plan 5.6/1: static security headers on every path, API included; the CSP comes from src/proxy.ts.
  async headers() {
    return [{ source: '/:path*', headers: staticSecurityHeaders() }];
  },
  async redirects() {
    return [
      // www to the bare domain in one step, API included; the query is carried over. The target is fixed, so nothing in the
      // request can name another site. `value` is a regular expression for the whole host name.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www\\.kazuist\\.com' }],
        destination: 'https://kazuist.com/:path*',
        statusCode: 308,
      },
      // Ek H rows 18-22: one 301 from the Casuist Turkish legal pages to the product legal pages.
      {
        source: '/tr/hukuki/:belge(uyari|gizlilik|cerezler|yapay-zeka|erisilebilirlik)',
        destination: '/hukuki/:belge',
        statusCode: 301,
      },
    ];
  },
};

export default config;
