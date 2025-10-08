@echo off
echo Starting StockPro with Docker...
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Docker is not running!
    echo Please start Docker Desktop first.
    pause
    exit /b 1
)

echo Building and starting containers...
docker-compose up -d

echo.
echo Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo Services are ready!
echo.
echo StockPro Application: http://localhost:8080
echo phpPgAdmin: http://localhost:5050
echo   - Email: admin@stockpro.com
echo   - Password: admin123
echo.
echo PostgreSQL Database:
echo   - Host: localhost
echo   - Port: 5432
echo   - Database: stock_management
echo   - User: postgres
echo   - Password: admin123
echo.
echo Press any key to stop the services...
pause

echo Stopping services...
docker-compose down
echo Services stopped.
pause 