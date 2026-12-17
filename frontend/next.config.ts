import type { NextConfig } from "next";

// NestJS backend origin. The browser calls /api/* on the frontend's own origin and Next proxies it here, so there is no
// CORS. The live event stream (/api/v1/draws/events) goes through the same rewrite.
const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // Emit a self-contained .next/standalone server for the container image. `npm run dev`/`start` locally are unaffected.
  output: "standalone",
  // Dev only: let other machines open the dev server by IP (http://<ip>:3001), e.g. the projector PC opening /display.
  allowedDevOrigins: ["*.*.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
    // Every screen renders from the live state the client loads, so the server prerender never reaches it. Check
    // only the segments that opt in with `export const instant = true`.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // "/" and "/control" open the control panel's main page (paths.home); the draw's pages moved under Scene 04 (/control/draw).
  async redirects() {
    return [
      { source: "/", destination: "/control/show", permanent: false },
      { source: "/control", destination: "/control/show", permanent: false },
      { source: "/control/results", destination: "/control/draw/results", permanent: false },
      { source: "/control/settings", destination: "/control/draw/settings", permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiBaseUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
