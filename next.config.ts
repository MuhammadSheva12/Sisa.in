import type { NextConfig } from "next";

// Konfigurasi Next.js.
const nextConfig: NextConfig = {
  // Hasilkan build mandiri (standalone) agar image Docker kecil.
  output: "standalone",
  // Teruskan /api/v1/* ke server Express sehingga browser cukup bicara ke satu alamat (cookie tidak lintas domain).
  async rewrites() {
    return [{
      source: "/api/v1/:path*",
      destination: `${process.env.API_INTERNAL_URL ?? "http://localhost:4000"}/api/v1/:path*`,
    }];
  },
  // Fitur eksperimental Next.js (umpan balik agen).
  experimental: {
    agentFeedback: true,
  },
  // Cache Components dan prefetch parsial dari Next.js versi baru.
  cacheComponents: true,
  partialPrefetching: true,
  // Proses file CSS dengan Tailwind lewat Turbopack.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
