import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    // Keep remotePatterns aligned with src/lib/image.ts.
    qualities: [75, 90],
    maximumDiskCacheSize: 256_000_000,
    maximumResponseBody: 15_000_000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.lumacdn.com",
      },
      {
        protocol: "https",
        hostname: "images.0xw.app",
      },
      {
        protocol: "https",
        hostname: "kthais.com",
        port: "",
        pathname: "/api/v1/**",
      },
      {
        protocol: "https",
        hostname: "**.kthais.com",
        port: "",
        pathname: "/api/v1/**",
      },
    ],
  },
  output: "standalone",
  async headers() {
    if (process.env.NODE_ENV !== "production") {
      return [];
    }
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
      {
        // Cache static videos (e.g. /videos/kth-spin.mp4) for 1 day + 7d SWR
        // instead of Next's default max-age=0. Trade-off: overwriting a video
        // in place may take up to 24h to refresh for returning visitors;
        // rename the file (e.g. kth-spin-v2.mp4) if an immediate swap is needed.
        source: "/videos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return { beforeFiles: [] };
    }
    return {
      afterFiles: [
        {
          source: "/api/:path*",
          destination: "http://localhost:8080/api/v1/:path*",
        },
      ],
    };
  },
};

export default nextConfig;
