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
  // "/" opens the control panel's Home (paths.home); the old Scenes page is Home now, and the old Results page is a Lucky Draw page.
  async redirects() {
    return [
      { source: "/", destination: "/control", permanent: false },
      { source: "/control/show", destination: "/control", permanent: false },
      { source: "/control/results", destination: "/control/draw/results", permanent: false },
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
