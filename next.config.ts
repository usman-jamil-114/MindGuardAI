// File 79 — next.config.ts
// What it does: Next.js settings. It also switches on Tailwind CSS through the Turbopack loader.

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
