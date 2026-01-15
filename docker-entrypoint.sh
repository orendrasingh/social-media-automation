#!/bin/sh
set -e

echo "Starting Social Media Poster..."

# Initialize database schema (prisma is already generated, just push schema)
echo "Initializing database schema..."
node node_modules/prisma/build/index.js db push --skip-generate

echo "Database ready!"

# Execute the main command
exec "$@"
