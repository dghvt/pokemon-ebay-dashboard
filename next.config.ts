import type { NextConfig } from "next";

// Every page in this app is private and shows live data for the signed-in
// owner, so we keep the simpler "always render fresh" model and leave
// Cache Components off. See docs/decisions.md.
const nextConfig: NextConfig = {
  cacheComponents: false,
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
