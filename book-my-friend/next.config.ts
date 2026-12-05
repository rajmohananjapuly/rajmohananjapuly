import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Book My Friend renders per-user data on most pages, so the classic
  // request-time rendering model is simpler than Cache Components for now.
  cacheComponents: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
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
