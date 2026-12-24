import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The website (/sw, /en) and the admin panel have separate root layouts,
    // so unknown addresses get one shared 404 page (src/app/global-not-found.tsx).
    globalNotFound: true,
  },
  // Older addresses: /cargo, and the order and freight forms,
  // which are now one quote form on /air-cargo and one on /sea-cargo. MNN no longer
  // buys goods for customers, so the old order forms lead to the quote forms too.
  async redirects() {
    return [
      { source: "/:lang(en|sw)/cargo", destination: "/:lang/air-cargo", permanent: false },
      // The shop's two parts were renamed For Order and Buy Now.
      { source: "/:lang(en|sw)/by-order", destination: "/:lang/for-order", permanent: true },
      { source: "/:lang(en|sw)/shop", destination: "/:lang/buy-now", permanent: true },
      { source: "/:lang(en|sw)/air-cargo/:form(order|freight)", destination: "/:lang/air-cargo", permanent: true },
      { source: "/:lang(en|sw)/sea-cargo/:form(order|freight)", destination: "/:lang/sea-cargo", permanent: true },
    ];
  },
  images: {
    // Photos are already shrunk to ~1200px in the browser before upload,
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
