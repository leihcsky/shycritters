import type { NextConfig } from "next";

/**
 * Static export for Cloudflare Pages.
 * No Worker / D1 / KV / R2 required for Phase 0B–5 client gameplay.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
