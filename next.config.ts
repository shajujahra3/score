import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: "/api/uploads/:path*",
      },
      {
        source: "/favicon.ico",
        destination: "/icon.svg",
      },
    ];
  },
  async headers() {
    return [
      {
        // Prevent browsers/proxies from caching HTML shells pointing to old chunk hashes after deploys
        source: "/((?!_next/static|_next/image|api/uploads|uploads|icon\\.svg).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
