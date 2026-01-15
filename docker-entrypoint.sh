#!/bin/sh
set -e

echo "Starting Social Media Poster..."

# Initialize database schema
echo "Initializing database schema..."
node node_modules/.bin/prisma db push --skip-generate

echo "Database ready!"

# Execute the main command
exec "$@"
