# syntax=docker/dockerfile:1
# Frontend (Next.js) built with `output: "standalone"` for a small runtime image (same recipe as ECP's).
# Build on a machine with internet + Podman, then `podman save`/`load`.
#
# IMPORTANT: `next build` serializes next.config into the standalone server.js, so the /api -> backend
# rewrite is fixed at BUILD time. API_BASE_URL is a build arg here; setting it at runtime does nothing.

# ---------- Stage 1: build ----------
FROM docker.io/library/node:22-bookworm-slim AS builder

WORKDIR /app

# Trust the corporate TLS-inspecting proxy's root CA (Cisco Umbrella): `npm ci` and next/font/google
# (IBM Plex, downloaded during `next build`) both go out through it.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY deploy-ca/cisco-umbrella-root-ca.crt /usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt
RUN update-ca-certificates
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt

RUN npm config set fetch-retries 5 \
    && npm config set fetch-retry-mintimeout 20000 \
    && npm config set fetch-retry-maxtimeout 120000

# Install ALL deps (tailwind, typescript... are needed for `next build`). Do NOT set
# NODE_ENV=production before this.
COPY package.json package-lock.json ./
RUN npm ci

# Backend origin baked into the /api rewrite. Defaults to the backend container's name on
# app-network, so its IP can change without a rebuild.
ARG API_BASE_URL=http://office-asset-backend:3401
ENV API_BASE_URL=${API_BASE_URL}
# Release shown on My Profile. Next inlines NEXT_PUBLIC_* into the browser bundle during `next build`.
ARG APP_VERSION=dev
ENV NEXT_PUBLIC_APP_VERSION=${APP_VERSION}
ENV NEXT_TELEMETRY_DISABLED=1

COPY . .
RUN npm run build

# ---------- Stage 2: runtime (standalone) ----------
FROM docker.io/library/node:22-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# The standalone server reads PORT and HOSTNAME. HOSTNAME=0.0.0.0 makes it reachable from
# other containers / nginx (the default binds localhost only).
ENV PORT=3400
ENV HOSTNAME=0.0.0.0
WORKDIR /app

# Standalone bundle (server.js + traced node_modules), plus static assets and public/, which
# Next does NOT copy into standalone by itself.
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
# HTTPS without nginx: a TLS proxy on PORT in front of server.js (which then listens on 127.0.0.1:3000).
# It uses /certs/office-asset.crt + .key mounted from the server, and serves plain HTTP when they are absent.
COPY scripts/https-server.mjs ./https-server.mjs

EXPOSE 3400

CMD ["node", "https-server.mjs"]
