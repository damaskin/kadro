import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  devIndicators: false,
  // Открыть dev-сервер с телефона: домашняя сеть и Tailscale.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "100.*.*.*"],
  images: { formats: ["image/webp"], minimumCacheTTL: 86_400 },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default nextConfig;
