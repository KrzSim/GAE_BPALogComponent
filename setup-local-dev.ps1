# Local Development Setup Script
# This script sets up your local development environment for testing

param(
    [string]$NodePath = "..\..\nodejs"
)

Write-Host "GAE_BPALogComponent - Local Development Setup" -ForegroundColor Cyan
Write-Host "=============================================`n" -ForegroundColor Cyan

# Resolve the Node.js path
$ResolvedNodePath = Resolve-Path $NodePath -ErrorAction SilentlyContinue

if (-not $ResolvedNodePath) {
    Write-Host "ERROR: Node.js not found at $NodePath" -ForegroundColor Red
    Write-Host "Please ensure the nodejs folder exists at: c:\dev\nodejs" -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Node.js folder found at: $ResolvedNodePath`n" -ForegroundColor Green

# Add Node.js to PATH
$env:PATH = "$ResolvedNodePath;$env:PATH"

# Verify Node.js and npm are accessible
Write-Host "Checking Node.js and npm versions..." -ForegroundColor Cyan
$nodeVersion = & node --version
$npmVersion = & npm --version
Write-Host "✓ Node.js: $nodeVersion" -ForegroundColor Green
Write-Host "✓ npm: $npmVersion`n" -ForegroundColor Green

# Install dependencies
Write-Host "Installing dependencies..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Failed to install dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Dependencies installed successfully`n" -ForegroundColor Green

# Display available commands
Write-Host "Setup complete! Available commands:" -ForegroundColor Cyan
Write-Host "`nFor running tests:" -ForegroundColor Yellow
Write-Host "  npm run test:development    # Run tests in development mode"
Write-Host "  npm run jest                # Run Jest tests (silent)"
Write-Host "  npm run jest:loud           # Run Jest tests (verbose)"
Write-Host "  npm run test:hybrid         # Run tests with hybrid profile"
Write-Host "`nFor development:" -ForegroundColor Yellow
Write-Host "  npm start                   # Start CDS service"
Write-Host "  cds watch                   # Run CDS in watch mode"
Write-Host "`nFor VS Code:" -ForegroundColor Yellow
Write-Host "  Ctrl+Shift+B                # Run default build task (cds watch)"
Write-Host "  Ctrl+Shift+D                # Run debug configuration"
Write-Host "  Use Command Palette (Ctrl+Shift+P) and search for 'Run Task' to see all available tasks"
Write-Host "`n"
