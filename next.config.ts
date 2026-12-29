import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "X-DNS-Prefetch-Control",
    value: "on"
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload"
  },
  {
    key: "X-Frame-Options",
    value: "DENY" // Prevents clickjacking by disabling iframes
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff" // Prevents MIME type sniffing
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin"
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()"
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self';",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://va.vercel-scripts.com https://s3.tradingview.com https://widgets.tradingview-widget.com https://*.tradingview.com https://*.tradingview-widget.com;",
      "style-src 'self' 'unsafe-inline' https://api.fontshare.com https://*.tradingview.com https://*.tradingview-widget.com;",
      "img-src 'self' data: https: blob:;",
      "font-src 'self' data: https://cdn.fontshare.com https://*.tradingview.com https://*.tradingview-widget.com;",
      "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://stats.g.doubleclick.net https://www.google.com https://www.googletagmanager.com https://*.clarity.ms https://c.bing.com https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com https://finnhub.io https://*.vercel-insights.com https://*.tradingview.com wss://*.tradingview.com https://*.tradingview-widget.com;",
      "frame-src 'self' https://*.tradingview.com https://*.tradingview-widget.com;",
      "frame-ancestors 'none';"
    ].join(" ")
  }
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/haberler/bilanco", destination: "/takvim/bilanco", permanent: true },
      { source: "/haberler/temettu", destination: "/takvim/temettu", permanent: true },
      { source: "/haberler/halka-arz", destination: "/takvim/halka-arz", permanent: true },
      { source: "/haberler/ekonomi", destination: "/takvim/ekonomi", permanent: true },
      { source: "/dashboard/news", destination: "/haberler", permanent: true },
      { source: "/dashboard/news/:slug", destination: "/haberler/:slug", permanent: true },
      { source: "/dashboard/calendar", has: [{ type: "query", key: "type", value: "economic" }], destination: "/takvim/ekonomi", permanent: true },
      { source: "/dashboard/calendar", has: [{ type: "query", key: "type", value: "dividend" }], destination: "/takvim/temettu", permanent: true },
      { source: "/dashboard/calendar", has: [{ type: "query", key: "type", value: "earnings" }], destination: "/takvim/bilanco", permanent: true },
      { source: "/dashboard/calendar", has: [{ type: "query", key: "type", value: "ipo" }], destination: "/takvim/halka-arz", permanent: true },
      { source: "/dashboard/calendar", destination: "/takvim", permanent: true },
      { source: "/dashboard/economic-calendar", destination: "/takvim/ekonomi", permanent: true },
      { source: "/dashboard/data", destination: "/varlik", permanent: true },
      { source: "/dashboard/varlik/:symbol", destination: "/varlik/:symbol", permanent: true },
      { source: "/dashboard/akademi", destination: "/akademi", permanent: true },
      { source: "/dashboard/sample-portfolio", destination: "/ornek-portfoy", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/dashboard",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/legal/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "assets.aceternity.com",
      },
    ],
  },
};

export default nextConfig;
