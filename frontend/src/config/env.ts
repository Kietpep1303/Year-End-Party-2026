// Public env values read by browser code. Server-only values (API_BASE_URL) stay in next.config.ts.

export const env = {
  // Empty in the normal setup: the browser calls /api/* on its own origin and next.config.ts
  // rewrites it to the NestJS backend. Set it only when the backend must be called directly.
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "",
};
