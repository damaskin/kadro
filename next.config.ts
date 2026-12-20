import type { NextConfig } from "next";

const isStatic = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  ...(isStatic
    ? {
        output: "export",
        trailingSlash: true,
        ...(basePath ? { basePath } : {}),
        images: { unoptimized: true },
      }
    : {
        cacheComponents: true,
        partialPrefetching: true,
        images: { formats: ["image/webp"], minimumCacheTTL: 86_400 },
        headers: async () => [
          {
            source: "/:path*",
            headers: [
              { key: "X-Content-Type-Options", value: "nosniff" },
              // SAMEORIGIN, а не DENY: страница показа /present встраивает студию в рамку телефона.
              { key: "X-Frame-Options", value: "SAMEORIGIN" },
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            ],
          },
        ],
      }),
  poweredByHeader: false,
  devIndicators: false,
  // Открыть dev-сервер с телефона: домашняя сеть и Tailscale.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "100.*.*.*"],
};

export default nextConfig;
