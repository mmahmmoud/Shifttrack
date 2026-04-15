#!/bin/sh
# docker-entrypoint.sh
# Runs at container startup. Applies any pending schema migrations, then
# starts the Next.js server.

set -e

echo "[entrypoint] Starting ShiftTrack..."
echo "[entrypoint] NODE_ENV=$NODE_ENV"

# Wait for MySQL to be reachable before attempting migrations.
# This is needed because Docker's depends_on doesn't wait for the DB to be ready.
if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] Waiting for database..."
  # Extract host:port from DATABASE_URL
  # Format: mysql://user:pass@host:port/db
  DB_HOST=$(echo "$DATABASE_URL" | sed -E 's|.*@([^:/]+):?([0-9]*)/.*|\1|')
  DB_PORT=$(echo "$DATABASE_URL" | sed -E 's|.*@[^:]+:([0-9]+)/.*|\1|')
  DB_PORT=${DB_PORT:-3306}

  for i in $(seq 1 30); do
    if nc -z "$DB_HOST" "$DB_PORT" 2>/dev/null; then
      echo "[entrypoint] Database is up."
      break
    fi
    echo "[entrypoint] Waiting for $DB_HOST:$DB_PORT... ($i/30)"
    sleep 2
  done
fi

# Apply schema (prisma db push is idempotent and safe for production when
# there are no breaking changes; use prisma migrate deploy for migration-based flow)
echo "[entrypoint] Running prisma db push..."
npx prisma db push --skip-generate || {
  echo "[entrypoint] WARNING: prisma db push failed. Continuing anyway (DB may already be up to date)."
}

echo "[entrypoint] Starting Next.js server..."
exec "$@"
