#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat << 'EOF'
🚀 SnipScale Control Script

Usage: ./scripts/run.sh <command>

Available commands:
  dev     Start MongoDB in Docker + Next.js & Redirect Service locally (hot-reload)
  prod    Build and run the full stack inside Docker Compose containers
  down    Stop all running local dev servers and Docker containers
  clean   Stop everything and remove containers, volumes, local images & build cache

Example:
  ./scripts/run.sh dev
EOF
}

# Show friendly usage menu if no flag/argument is provided
if [ -z "${1:-}" ]; then
  usage
  exit 0
fi

MODE="$1"

# Resolve repo root regardless of where the script is called from
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Wait for Docker with timeout (max 10 seconds)
DOCKER_WAIT_TIMEOUT=10
DOCKER_WAIT_START=$(date +%s)
until docker info > /dev/null 2>&1; do
  DOCKER_WAIT_CURRENT=$(date +%s)
  DOCKER_WAIT_ELAPSED=$((DOCKER_WAIT_CURRENT - DOCKER_WAIT_START))
  
  if [ $DOCKER_WAIT_ELAPSED -gt $DOCKER_WAIT_TIMEOUT ]; then
    echo "❌ Docker daemon not responding after ${DOCKER_WAIT_TIMEOUT}s"
    echo "💡 Try: sudo systemctl start docker (or open Docker Desktop on Mac)"
    exit 1
  fi
  
  echo "⏳ Waiting for Docker daemon... (${DOCKER_WAIT_ELAPSED}s)"
  sleep 2
done

stop_local_procs() {
  local pids
  pids=$(lsof -ti:3000,3001 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "🔪 Stopping local processes on ports 3000/3001..."
    echo "$pids" | xargs kill -9 2>/dev/null || true
  fi
}

case "$MODE" in
  dev)
    echo "🛠️  Starting SnipScale in DEV mode (hot-reload)..."
    
    if ! docker ps --format '{{.Names}}' | grep -q '^snipscale-mongo$'; then
      echo "📦 Starting MongoDB container..."
      docker compose up -d mongo
    fi

    trap 'echo -e "\n🛑 Stopping dev servers..."; stop_local_procs; exit 0' SIGINT SIGTERM

    echo "🚀 Starting Redirect Service on http://localhost:3001..."
    (cd apps/redirect-service && MONGO_URI="mongodb://localhost:27017/urlshortener" npm run dev) &

    echo "🎨 Starting Next.js Frontend on http://localhost:3000..."
    (cd apps/frontend && npm run dev) &

    wait
    ;;

  prod)
    stop_local_procs
    echo "🚢 Starting SnipScale in PROD mode (Docker Compose containers)..."
    docker compose up --build -d
    echo "✅ Stack is running:"
    echo "   - Frontend: http://localhost:3000"
    echo "   - API:      http://localhost:3001/health"
    echo "💡 Run 'docker compose logs -f' to stream logs or './scripts/run.sh down' to stop."
    ;;

  down)
    echo "🛑 Stopping all SnipScale services (local processes + Docker containers)..."
    stop_local_procs
    docker compose down
    ;;

  clean)
    echo "🧹 Performing full cleanup (processes, containers, volumes, local images)..."
    stop_local_procs
    docker compose down -v --rmi local --remove-orphans
    docker builder prune -f
    echo "✨ Clean slate ready!"
    ;;

  -h|--help|help)
    usage
    exit 0
    ;;

  *)
    echo "❌ Unknown command: '$MODE'"
    echo ""
    usage
    exit 1
    ;;
esac
