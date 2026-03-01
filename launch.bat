@echo off
title PRISM — Investigative Intelligence Platform
color 0B

echo.
echo  ============================================
echo   PRISM — Investigative Intelligence Platform
echo   Gemini Live Agent Challenge
echo  ============================================
echo.

:: Check prerequisites
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Install Python 3.10+
    pause
    exit /b 1
)
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Install Node 20+
    pause
    exit /b 1
)
where cargo >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Rust not found. Install from https://rustup.rs
    pause
    exit /b 1
)

:: Install backend deps if needed
if not exist "backend\.venv\Scripts\python.exe" (
    echo [SETUP] Creating Python virtual environment...
    cd backend
    python -m venv .venv
    call .venv\Scripts\activate.bat
    pip install -r requirements.txt
    cd ..
) else (
    echo [OK] Backend venv ready
)

:: Install frontend deps if needed
if not exist "frontend\node_modules" (
    echo [SETUP] Installing frontend dependencies...
    cd frontend
    npm install
    cd ..
) else (
    echo [OK] Frontend deps ready
)

echo.
echo [STARTING] Backend API on http://localhost:8000
start "PRISM Backend" /min cmd /c "cd /d %~dp0backend && .venv\Scripts\python.exe -m app.main"
timeout /t 3 /nobreak >nul

echo [STARTING] PRISM Desktop App (Tauri + Next.js)
echo  First launch compiles Rust — may take a few minutes...
echo.

cd /d %~dp0frontend
npx tauri dev

:: When Tauri window closes, clean up backend
echo.
echo [SHUTDOWN] Stopping backend...
taskkill /fi "windowtitle eq PRISM Backend" /f >nul 2>&1
echo  PRISM shut down. Goodbye.
timeout /t 2 /nobreak >nul
