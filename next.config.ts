import type { NextConfig } from "next";

/**
 * Built as a static site for GitHub Pages.
 *
 * The site lives under a sub-path (https://<user>.github.io/<repo>/), so the
 * deploy workflow passes that path in as NEXT_PUBLIC_BASE_PATH. Locally it is
 * empty and the site runs at the root as usual.
 *
 * Static export doesn't support Cache Components or Partial Prefetching yet
 * (see node_modules/next/dist/docs/app/guides/static-exports.md), so both stay off.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // /privacy -> /privacy/index.html, which GitHub Pages serves without extra config
  trailingSlash: true,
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
