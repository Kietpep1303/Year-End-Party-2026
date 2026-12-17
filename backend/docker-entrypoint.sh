#!/bin/sh
# Entrypoint for the backend container.
# 1) Run TypeORM migrations from compiled JS (creates the DB if missing, idempotent).
#    DB_* and the other settings come from the container environment (compose env_file).
# 2) Start the API as ONE process, never a cluster: the fire-key timer, the live event
#    stream (SSE) and the count of connected displays live in memory, so a second instance
#    would fire on its own and miss the other's changes. The container's restart policy restarts it.
set -e

echo "==> Running database migrations..."
node dist/libs/migrations/scripts/runMigrations.js

echo "==> Starting backend..."
exec node dist/src/main.js
