import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";

// Strip the /api path suffix to get the bare origin for CSP connect-src / img-src
const apiOrigin = (
  process.env.NEXT_PUBLIC_CLIENT_API_URL ?? "http://localhost:5000/api"
)
  .replace(/\/api(\/v\d+)?\/?$/, "")
  .replace(/\/+$/, "");

const csp = [
  "default-src 'self'",
  // 'unsafe-inline' required for Next.js inline scripts (__NEXT_DATA__ etc.)
  // 'unsafe-eval' only needed for Turbopack HMR in development
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // next/image proxies remote images through /_next/image (self-origin);
  // apiOrigin covers direct /uploads/** asset tags; R2 covers CDN images
  `img-src 'self' data: blob: ${apiOrigin} https://*.r2.cloudflarestorage.com`,
  // next/font/google self-hosts fonts under /_next/static/
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}${isDev ? " ws://localhost:* wss://localhost:*" : ""}`,
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // 2-year HSTS; browsers ignore this on plain-HTTP responses in dev
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/uploads/**"
      },
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com"
      }
    ]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
