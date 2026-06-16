@echo off
REM SHEILD Quick Setup Script for Windows
REM Initializes entire project in one command

cls
echo ╔════════════════════════════════════════╗
echo ║  🛡️  SHEILD Quick Setup v1.0           ║
echo ║  Women Safety Platform                 ║
echo ╚════════════════════════════════════════╝
echo.

REM Check prerequisites
echo ✓ Checking prerequisites...
where docker >nul 2>nul || (
  echo ❌ Docker not found. Install from https://docker.com
  pause
  exit /b 1
)
where node >nul 2>nul || (
  echo ❌ Node.js not found. Install from https://nodejs.org
  pause
  exit /b 1
)

REM Copy environment file
echo ✓ Setting up environment...
if not exist .env (
  copy .env.example .env
  echo   Created .env file (edit with your API keys)
) else (
  echo   .env already exists
)

REM Start Docker services
echo ✓ Starting Docker services...
docker-compose up -d --build

REM Wait for services
echo ✓ Waiting for services to be ready (10 seconds)...
timeout /t 10 /nobreak

REM Run database migrations
echo ✓ Running database migrations...
docker-compose exec -T server npm run db:migrate

REM Display access info
echo.
echo ╔════════════════════════════════════════╗
echo ║  🚀 SHEILD IS READY!                   ║
echo ╠════════════════════════════════════════╣
echo ║  Web App:  http://localhost:5173       ║
echo ║  API:      http://localhost:5000/api   ║
echo ║  ML:       http://localhost:8000       ║
echo ║  DB:       PostgreSQL on :5432         ║
echo ║  Cache:    Redis on :6379              ║
echo ║                                        ║
echo ║  Demo:     +919876543210 / demo@123    ║
echo ╚════════════════════════════════════════╝
echo.
echo 📝 Next steps:
echo   1. Open http://localhost:5173 in browser
echo   2. Register or login
echo   3. Click big red SOS button to test
echo   4. View logs: docker-compose logs -f
echo   5. Stop services: docker-compose down
echo.
pause
