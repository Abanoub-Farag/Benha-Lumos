#!/bin/sh
set -e

# Apply Prisma migrations
echo "Applying database migrations..."
npx prisma migrate deploy

# Seed in development
if [ "$NODE_ENV" = "development" ]; then
  echo "Running database seed..."
  node prisma/seed.js || true
fi

exec "$@"
