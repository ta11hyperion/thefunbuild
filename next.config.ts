import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents stays off: it forbids the explicit `runtime = 'nodejs'` route export the auth route uses.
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
