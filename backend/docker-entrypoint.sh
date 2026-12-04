#!/bin/sh
set -e

# The generated Prisma client lives in src/generated, which the compose bind mount
# replaces with the host directory, so it must be generated at container start.
echo "Generating Prisma client..."
npx prisma generate

# Apply Prisma migrations
echo "Applying database migrations..."
npx prisma migrate deploy

# Seed in development
if [ "$NODE_ENV" = "development" ]; then
  echo "Running database seed..."
  node prisma/seed.js || true
fi

exec "$@"
