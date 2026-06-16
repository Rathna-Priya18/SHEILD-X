#!/bin/bash
# SHEILD Quick Setup Script
# Initializes entire project in one command

set -e

echo "╔════════════════════════════════════════╗"
echo "║  🛡️  SHEILD Quick Setup v1.0           ║"
echo "║  Women Safety Platform                 ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Step 1: Check prerequisites
echo "✓ Checking prerequisites..."
command -v docker >/dev/null 2>&1 || { echo "❌ Docker not found. Install from https://docker.com"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "❌ Node.js not found. Install from https://nodejs.org"; exit 1; }

# Step 2: Copy environment file
echo "✓ Setting up environment..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "  Created .env file (edit with your API keys)"
else
  echo "  .env already exists"
fi

# Step 3: Initialize directories
echo "✓ Initializing directories..."
mkdir -p server/src/{config,controllers,services,middleware,routes,db}
mkdir -p client/src/{pages,components,utils}
mkdir -p ml-service
mkdir -p docs

# Step 4: Start Docker services
echo "✓ Starting Docker services..."
docker-compose up -d --build

# Step 5: Wait for services to be ready
echo "✓ Waiting for services to be ready..."
sleep 10

# Step 6: Run database migrations
echo "✓ Running database migrations..."
docker-compose exec -T server npm run db:migrate || true

# Step 7: Display access info
echo ""
echo "╔════════════════════════════════════════╗"
echo "║  🚀 SHEILD IS READY!                   ║"
echo "╠════════════════════════════════════════╣"
echo "║  Web App:  http://localhost:5173       ║"
echo "║  API:      http://localhost:5000/api   ║"
echo "║  ML:       http://localhost:8000       ║"
echo "║  DB:       PostgreSQL on :5432         ║"
echo "║  Cache:    Redis on :6379              ║"
echo "║                                        ║"
echo "║  Demo:     +919876543210 / demo@123    ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "📝 Next steps:"
echo "  1. Open http://localhost:5173 in browser"
echo "  2. Register or login"
echo "  3. Click big red SOS button to test"
echo "  4. View logs: docker-compose logs -f"
echo "  5. Stop services: docker-compose down"
echo ""
