import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // P6: hide the idle dev badge so it does not sit on Pip's screen in demos.
  // Errors and DevTools still show. Has no effect on production builds.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
