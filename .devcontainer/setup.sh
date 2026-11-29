#!/bin/bash
echo "Setting up snipscale..."

if [ -d "apps/redirect-service" ]; then
  echo "Installing redirect-service deps..."
  (cd apps/redirect-service && npm install || echo "redirect-service npm install failed, will retry manually")
fi

if [ -d "apps/frontend" ]; then
  echo "Installing frontend deps..."
  (cd apps/frontend && npm install || echo "frontend npm install failed, will retry manually")
fi

echo "Setup done. After container starts, run: docker compose up --build"