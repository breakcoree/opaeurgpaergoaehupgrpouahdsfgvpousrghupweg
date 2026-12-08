@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title AvitoType

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Install Node.js 22.13 or newer.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1"
if not errorlevel 1 (
  echo AvitoType is already running.
  start "" "http://localhost:3000"
  exit /b 0
)

if not exist "node_modules\express\package.json" (
  echo Installing dependencies...
  call npm ci
  if errorlevel 1 (
    echo npm ci failed.
    pause
    exit /b 1
  )
)

echo Starting AvitoType...
start "AvitoType server" cmd /k "node server/index.js"
ping 127.0.0.1 -n 3 >nul
start "" "http://localhost:3000"
exit /b 0
