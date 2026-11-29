@echo off
TITLE Studio GFX - Windows Desktop App
echo =========================================================================
echo    Studio GFX - Windows Desktop App
echo =========================================================================
echo  [1/3] Checking Node.js environment...
node -v >nul 2>&1
IF ERRORLEVEL 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

echo  [2/3] Checking project dependencies...
IF NOT EXIST node_modules (
    echo [ERROR] Dependencies are not installed. Run npm install first.
    pause
    exit /b 1
)

echo  [3/3] Starting Studio GFX Desktop...
npm run electron:dev

pause
