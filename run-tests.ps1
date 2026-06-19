# Run tests for GAE_BPALogComponent without group policy restrictions
# Usage: .\run-tests.ps1

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('development', 'verbose', 'all', 'hybrid')]
    [string]$Mode = 'development'
)

$nodeExe = "C:\dev\nodejs\node.exe"
$jestPath = ".\node_modules\jest\bin\jest.js"

Write-Host "GAE_BPALogComponent - Test Runner" -ForegroundColor Cyan
Write-Host "==================================`n" -ForegroundColor Cyan

# Verify Node.js exists
if (-not (Test-Path $nodeExe)) {
    Write-Host "ERROR: Node.js not found at $nodeExe" -ForegroundColor Red
    exit 1
}

Write-Host "Running tests in $Mode mode...`n" -ForegroundColor Yellow

switch ($Mode) {
    'development' {
        Write-Host "Development mode: OData service tests (silent)" -ForegroundColor Cyan
        & $nodeExe $jestPath --testPathIgnorePatterns=native --coverageReporters=text --reporters=default --silent
    }
    'verbose' {
        Write-Host "Verbose mode: OData service tests with output" -ForegroundColor Cyan
        & $nodeExe $jestPath --testPathIgnorePatterns=native --coverageReporters=text --reporters=default
    }
    'all' {
        Write-Host "All tests mode" -ForegroundColor Cyan
        & $nodeExe $jestPath
    }
    'hybrid' {
        Write-Host "Hybrid mode (requires database)" -ForegroundColor Cyan
        Write-Host "Note: This requires better-sqlite3 native module compiled" -ForegroundColor Yellow
        & $nodeExe $jestPath --detectOpenHandles --forceExit --silent --coverageReporters=text --reporters=default
    }
}

$exitCode = $LASTEXITCODE
if ($exitCode -eq 0) {
    Write-Host "`n✓ Tests passed!" -ForegroundColor Green
} else {
    Write-Host "`n✗ Tests failed with exit code: $exitCode" -ForegroundColor Red
}

exit $exitCode
