#!/bin/bash
set -e
echo "Setting up snipscale in Codespaces..."

# Check tools
node --version
npm --version
docker --version
docker compose version || docker-compose --version

# Install deps if services exist
if [ -d "apps/redirect-service" ]; then
  echo "Installing redirect-service deps..."
  (cd apps/redirect-service && npm install)
fi

if [ -d "apps/frontend" ]; then
  echo "Installing frontend deps..."
  (cd apps/frontend && npm install)
fi

echo "Setup done. Run: docker compose up --build"