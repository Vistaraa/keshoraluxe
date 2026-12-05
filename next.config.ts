import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isProd = process.env.NODE_ENV === "production";

/**
 * Content Security Policy. Next.js and next-intl inject small inline scripts, so
 * 'unsafe-inline' is needed for scripts until nonce-based CSP is set up; everything
 * else is locked to this site plus Razorpay (checkout) and Cloudinary (images).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  "media-src 'self' https://res.cloudinary.com",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")" },
  // HSTS only matters (and is only honoured) over HTTPS — i.e. the live site. Not applied to
  // subdomains, so other services on the domain (e.g. webmail) aren't affected.
  ...(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
];

const noStoreHeaders = [{ key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" }];

const nextConfig: NextConfig = {
  // Lets a debug dev server run beside the production build without overwriting it.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // A stray lockfile in the home folder confuses root detection.
  outputFileTracingRoot: path.join(__dirname),
  // Rendered on the server for GST invoices and Excel workbooks; keep out of webpack bundle.
  serverExternalPackages: ["@react-pdf/renderer", "exceljs"],
  // Read from disk at request time (share image) — make sure the hosting bundle includes it.
  outputFileTracingIncludes: { "/[locale]/opengraph-image": ["./public/brand/logo-full.png"] },
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/account/:path*", headers: noStoreHeaders },
      { source: "/:locale(en|gu|hi)/account/:path*", headers: noStoreHeaders },
      { source: "/checkout/:path*", headers: noStoreHeaders },
      { source: "/:locale(en|gu|hi)/checkout/:path*", headers: noStoreHeaders },
      { source: "/login", headers: noStoreHeaders },
      { source: "/:locale(en|gu|hi)/login", headers: noStoreHeaders },
    ];
  },
  images: {
    qualities: [55, 75, 85],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default withNextIntl(nextConfig);
