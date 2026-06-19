# PowerShell Profile Auto-Setup Script
# Run this ONCE to set everything up permanently

Write-Host ""
Write-Host "==== GAE_BPALogComponent PowerShell Setup ====" -ForegroundColor Cyan
Write-Host ""

$profileExists = Test-Path $PROFILE
Write-Host "Profile: $PROFILE" -ForegroundColor Yellow
Write-Host "Exists: $(if ($profileExists) { 'Yes' } else { 'No' })" -ForegroundColor Yellow
Write-Host ""

if (-not $profileExists) {
    Write-Host "Creating profile..." -ForegroundColor Cyan
    New-Item -Path (Split-Path $PROFILE) -ItemType Directory -Force | Out-Null
    New-Item -Path $PROFILE -ItemType File -Force | Out-Null
    Write-Host "Created!" -ForegroundColor Green
    Write-Host ""
}

$lines = @(
    "",
    "# GAE_BPALogComponent Development",
    "`$projectPath = 'C:\dev\projects\GAE_BPALogComponent'",
    "`$env:PATH = 'C:\dev\git\cmd;C:\dev\nodejs;' + `$env:PATH",
    "if (Test-Path `"`$projectPath\.dev-utils.ps1`") { . `"`$projectPath\.dev-utils.ps1`" }",
    "Set-Alias proj { Set-Location `$projectPath } -Force 2>$null",
    ""
)

Write-Host "Adding configuration..." -ForegroundColor Cyan
foreach ($line in $lines) {
    Add-Content -Path $PROFILE -Value $line -ErrorAction SilentlyContinue
}

Write-Host "Done! Reload profile?" -ForegroundColor Cyan -NoNewline
$ans = Read-Host " (y/n)"

if ($ans -eq "y") {
    . $PROFILE
    Write-Host ""
    Write-Host "Ready! Type: help-dev" -ForegroundColor Green
}
