@echo off
REM Double-click launcher for Badge Forge.
REM Starts the Vite dev server; the browser opens automatically (server.open: true in vite.config.js).

cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies first time, hang on...
  call npm install --no-audit --no-fund
)

echo Starting Badge Forge at http://localhost:5173
echo Close this window to stop the server.
echo.
call npm run dev
pause
