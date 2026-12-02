import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy.
 * - 'unsafe-inline' in script-src: Next.js streams small inline <script> tags into every page
 *   (hydration data). The strict alternative (per-request nonces) needs middleware + dynamic
 *   rendering, which would disable ISR/static pages. See README "Security".
 * - 'unsafe-inline' in style-src: next/image and next/font emit inline style attributes.
 * - https://telegram.org: the official Telegram Mini App script.
 * - Development only: 'unsafe-eval' (React dev tooling) and ws: (hot reload).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://telegram.org${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors https://web.telegram.org https://*.telegram.org",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    // Local images only (/public). No remote domains are allowed.
    remotePatterns: [],
    formats: ["image/avif", "image/webp"],
  },
  // Lets USE_SAMPLE_DATA=true also work on Vercel (the CSVs are read from disk).
  outputFileTracingIncludes: {
    "/*": ["./sample-data/**/*"],
  },
  // The homepage IS the shop. Old /shop links (query string is kept) go to /.
  async redirects() {
    return [
      { source: "/shop", destination: "/", permanent: true },
      { source: "/shop/:path*", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
