#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[finpilot] Syncing database schema..."
  node ./node_modules/prisma/build/index.js db push --skip-generate
fi

echo "[finpilot] Starting FinPilot server..."
exec node server.js
