# syntax=docker/dockerfile:1
# Multi-stage build for the NestJS backend (same recipe as ECP's).
# Build on a machine that HAS internet + Podman, then `podman save` the image and
# `podman load` it on the air-gapped server. node_modules are installed for Linux here,
# so they work on the target host.

# ---------- Stage 1: build (TypeScript -> dist/, incl. libs/migrations) ----------
FROM docker.io/library/node:22-bookworm-slim AS builder

WORKDIR /app

# Trust the corporate TLS-inspecting proxy's root CA (Cisco Umbrella) so `npm ci`
# can reach registry.npmjs.org from inside the podman WSL2 VM. Without this,
# downloads fail with UNABLE_TO_GET_ISSUER_CERT_LOCALLY.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY deploy-ca/cisco-umbrella-root-ca.crt /usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt
RUN update-ca-certificates
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt

# Retry on transient network errors.
RUN npm config set fetch-retries 5 \
    && npm config set fetch-retry-mintimeout 20000 \
    && npm config set fetch-retry-maxtimeout 120000

# Install ALL deps (devDeps are needed for `nest build`).
COPY package.json package-lock.json ./
RUN npm ci

# `nest build` also compiles libs/migrations (the migrations and runMigrations).
COPY . .
RUN npm run build

# ---------- Stage 2: runtime (prod deps only) ----------
FROM docker.io/library/node:22-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app

# Trust the corporate root CA here too (see the builder stage).
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY deploy-ca/cisco-umbrella-root-ca.crt /usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt
RUN update-ca-certificates
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/cisco-umbrella-root-ca.crt

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY docker-entrypoint.sh ./
# Strip CRLF in case the file was checked out on Windows, otherwise the shebang
# becomes `/bin/sh\r` and exec fails with "No such file".
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

EXPOSE 3000

# Runs DB migrations once, then starts the API.
ENTRYPOINT ["./docker-entrypoint.sh"]
