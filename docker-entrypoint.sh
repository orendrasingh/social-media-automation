#!/bin/sh
set -e

echo "Starting Social Media Poster..."
echo "Database will be created on first access"

# Execute the main command
exec "$@"
