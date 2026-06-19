@echo off
REM Local Development Setup Script for GAE_BPALogComponent
REM This script sets up the environment and installs dependencies

setlocal enabledelayedexpansion

echo.
echo GAE_BPALogComponent - Local Development Setup
echo =============================================
echo.

REM Set Node.js path
set NODE_PATH=..\..\nodejs

REM Check if Node.js directory exists
if not exist "%NODE_PATH%" (
    echo ERROR: Node.js not found at %NODE_PATH%
    echo Please ensure the nodejs folder exists at: c:\dev\nodejs
    pause
    exit /b 1
)

REM Get absolute path
for %%I in ("%NODE_PATH%") do set NODE_PATH_ABS=%%~fI

echo Found Node.js at: %NODE_PATH_ABS%
echo.

REM Add Node.js to PATH
set PATH=%NODE_PATH_ABS%;%PATH%

REM Check Node.js version
echo Checking Node.js and npm versions...
call node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js not accessible at %NODE_PATH_ABS%
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo Node.js: %NODE_VERSION%
echo npm: %NPM_VERSION%
echo.

REM Install dependencies
echo Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo Setup complete! Available test commands:
echo.
echo npm run test:development    - Development tests (silent)
echo npm run jest                - Jest tests (silent)
echo npm run jest:loud           - Jest tests (verbose)
echo npm run test:hybrid         - Hybrid profile tests
echo.
echo Development commands:
echo npm start                   - Start CDS service
echo cds watch                   - CDS watch mode
echo.
echo Use VS Code Command Palette (Ctrl+Shift+P) and search for "Run Task"
echo to execute tests with a user-friendly interface.
echo.

pause
