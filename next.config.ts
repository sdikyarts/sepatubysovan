import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Product photos uploaded from the admin area live in each branch's public
  // product-photos bucket (<branch>.storage.<cell>.<region>.aws.neon.tech).
  images: {
    // Shoe photos show compression at the default 75. As the only entry, 90 is used for every image.
    qualities: [90],
    remotePatterns: [{ protocol: "https", hostname: "**.aws.neon.tech", pathname: "/product-photos/**" }],
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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
