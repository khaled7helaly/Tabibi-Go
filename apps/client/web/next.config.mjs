import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js');

const DEFAULT_CLIENT_API_URL = 'http://localhost:5000/api';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    '/api/og/providers/[id]': ['./src/features/provider/og/fonts/**'],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // The browser only talks to /api/v1 on our own origin. Next forwards it to the Client API,
  // so the session cookie stays first-party and no CORS is needed.
  async rewrites() {
    const apiUrl = (
      process.env.CLIENT_API_URL ||
      process.env.NEXT_PUBLIC_CLIENT_API_URL ||
      DEFAULT_CLIENT_API_URL
    ).replace(/\/+$/, '');
    return [{ source: '/api/v1/:path*', destination: `${apiUrl}/:path*` }];
  },
};

export default withNextIntl(nextConfig);
