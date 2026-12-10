import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The website (/sw, /en) and the admin panel have separate root layouts,
    // so unknown addresses get one shared 404 page (src/app/global-not-found.tsx).
    globalNotFound: true,
  },
  // The cargo pages came from the MTG website, where the choice of air or sea was at
  // /cargo. Here it is the home page. Links the MTG website forwards still land right.
  async redirects() {
    return [
      { source: "/:lang(en|sw)/cargo", destination: "/:lang", permanent: true },
      { source: "/:lang(en|sw)/air-cargo", destination: "/:lang#air", permanent: true },
      { source: "/:lang(en|sw)/sea-cargo", destination: "/:lang#sea", permanent: true },
    ];
  },
  images: {
    // Customers' photos are already shrunk to ~1200px in the browser before upload,
    // so they are served straight from Supabase Storage (no image-optimisation quota used).
    unoptimized: true,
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
