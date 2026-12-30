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
    return [
      { source: '/:path*', headers: staticSecurityHeaders() },
      // `v` is taken from the content of the font (font-surumu.test.ts), so an address never changes what it holds. Asked for
      // again on a reload and answered with 304, a preloaded font left the load of the page unfinished in WebKit
      // (tests/e2e/specs/yenileme.spec.ts).
      {
        source: '/fonts/:path*',
        has: [{ type: 'query', key: 'v' }],
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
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
      // The countdown page went with its date (12 December 2026). Temporary, so the address can be used again.
      { source: '/lansman', destination: '/', permanent: false },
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
