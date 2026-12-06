#!/usr/bin/env bash
set -euo pipefail

DEV_COMPOSE="compose.dev.yml"
PROD_COMPOSE="compose.prod.yml"

usage() {
  cat << 'EOF'
🚀 SnipScale Control Script

Usage: ./scripts/run.sh <command>

Available commands:
  dev:local  Start MongoDB in Docker + Next.js & Redirect Service locally (hot-reload)
  dev        Run full stack in Docker Compose dev mode (compose.dev.yml)
  prod       Build and run the full stack in production mode (compose.prod.yml)
  ci:dry     Dry-run all GitHub Actions workflows locally via act
  down       Stop all running local dev servers and Docker Compose stacks
  clean      Stop everything and remove containers, volumes, local images & build cache

Example:
  ./scripts/run.sh dev:local
EOF
}

if [ -z "${1:-}" ]; then
  usage
  exit 0
fi

MODE="$1"

# Resolve repo root regardless of where the script is called from
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Load root .env if present (so MONGO_USER / MONGO_PASSWORD are available for dev:local)
if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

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
  local pids=""
  if command -v lsof > /dev/null 2>&1; then
    pids=$(lsof -ti:3000,3001 2>/dev/null || true)
  elif command -v fuser > /dev/null 2>&1; then
    fuser -k 3000/tcp 3001/tcp > /dev/null 2>&1 || true
    return
  fi

  if [ -n "$pids" ]; then
    echo "🔪 Stopping local processes on ports 3000/3001..."
    echo "$pids" | xargs kill -9 2>/dev/null || true
  fi
}

case "$MODE" in
  dev:local)
    stop_local_procs
    echo "🛠️  Starting SnipScale in DEV:LOCAL mode (Docker Mongo + local hot-reload)..."

    echo "📦 Starting MongoDB container from ${DEV_COMPOSE}..."
    docker compose -f "$DEV_COMPOSE" up -d --wait mongo

    # Build auth-aware URI if MONGO_USER/MONGO_PASSWORD are set in .env
    if [ -n "${MONGO_USER:-}" ] && [ -n "${MONGO_PASSWORD:-}" ]; then
      LOCAL_MONGO_URI="mongodb://${MONGO_USER}:${MONGO_PASSWORD}@127.0.0.1:27017/urlshortener?authSource=admin"
    else
      LOCAL_MONGO_URI="mongodb://127.0.0.1:27017/urlshortener"
    fi

    trap 'echo -e "\n🛑 Stopping dev servers..."; stop_local_procs; exit 0' SIGINT SIGTERM

    echo "🚀 Starting Redirect Service on http://localhost:3001..."
    (cd apps/redirect-service && PORT=3001 MONGO_URI="$LOCAL_MONGO_URI" npm run dev) &

    # Brief pause so backend claims 3001 cleanly before Next.js boots on 3000
    sleep 1

    echo "🎨 Starting Next.js Frontend on http://localhost:3000..."
    (cd apps/frontend && PORT=3000 npm run dev) &

    wait
    ;;

  dev)
    stop_local_procs
    echo "🐳 Starting SnipScale in DEV mode (${DEV_COMPOSE})..."
    docker compose -f "$DEV_COMPOSE" up --build
    ;;

    prod)
    stop_local_procs
    echo "🚢 Starting SnipScale in PROD mode (${PROD_COMPOSE})..."
    docker compose -f "$PROD_COMPOSE" pull
    docker compose -f "$PROD_COMPOSE" up -d --remove-orphans
    echo "✅ Stack is running:"
    echo "   - App:    https://labs.deepakpun.com"
    echo "   - Health: https://labs.deepakpun.com/health"
    echo "💡 Run 'docker compose -f ${PROD_COMPOSE} logs -f' to stream logs or './scripts/run.sh down' to stop."
    ;;

    ci:dry)
    if ! command -v act > /dev/null 2>&1; then
      echo "❌ 'act' is not installed."
      echo "💡 Install with: curl --proto '=https' --tlsv1.2 -sSf https://githubusercontent.com | sudo bash -s -- -b /usr/local/bin"
      exit 1
    fi

    shopt -s nullglob
    WORKFLOWS=(.github/workflows/*.yml .github/workflows/*.yaml)
    shopt -u nullglob

    if [ ${#WORKFLOWS[@]} -eq 0 ]; then
      echo "❌ No workflow files found in .github/workflows/"
      exit 1
    fi

    SECRET_ARGS=()
    if [ -f ".env" ]; then
      SECRET_ARGS=(--secret-file .env)
    else
      echo "⚠️  No .env file found; running without --secret-file..."
    fi

    echo "🧪 Running act dry-run across ${#WORKFLOWS[@]} workflow(s)..."
    for wf in "${WORKFLOWS[@]}"; do
      echo "--------------------------------------------------"
      echo "📄 Checking: $wf"
      act workflow_dispatch -n -W "$wf" "${SECRET_ARGS[@]}"
    done
    echo "--------------------------------------------------"
    echo "✅ All ${#WORKFLOWS[@]} workflow(s) passed dry-run!"
    ;;

  down)
    echo "🛑 Stopping all SnipScale services (local processes + Docker stacks)..."
    stop_local_procs
    [ -f "$DEV_COMPOSE" ] && docker compose -f "$DEV_COMPOSE" down --remove-orphans
    [ -f "$PROD_COMPOSE" ] && docker compose -f "$PROD_COMPOSE" down --remove-orphans
    ;;

  clean)
    echo "🧹 Performing full cleanup (processes, containers, volumes, local images)..."
    stop_local_procs
    [ -f "$DEV_COMPOSE" ] && docker compose -f "$DEV_COMPOSE" down -v --rmi local --remove-orphans
    [ -f "$PROD_COMPOSE" ] && docker compose -f "$PROD_COMPOSE" down -v --rmi local --remove-orphans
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
