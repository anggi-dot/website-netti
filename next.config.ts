import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.37", "localhost", "127.0.0.1"],
  images: {
    // Storefront images use plain <img> with Sharp-processed banner uploads and WebP static fallbacks.
    // Keep Next's optimizer off until every product/banner component is migrated to next/image with
    // an explicit BOS asset-host allowlist. The old wildcard https://** pattern was removed.
    unoptimized: true,
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", port: "3000", pathname: "/storefront-assets/**" },
      { protocol: "http", hostname: "localhost", port: "3000", pathname: "/storefront-assets/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
