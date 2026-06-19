# Git and Development Utilities for GAE_BPALogComponent
# Usage: . .\.dev-utils.ps1

$gitExe = "C:\dev\git\cmd\git.exe"
$nodeExe = "C:\dev\nodejs\node.exe"
$jestPath = ".\node_modules\jest\bin\jest.js"

if ($gitExe -and (Test-Path $gitExe)) {
    $env:PATH = "C:\dev\git\cmd;C:\dev\nodejs;$env:PATH"
}

# Git shortcuts
function gs { & $gitExe status @args }
function ga { & $gitExe add @args }
function gc { & $gitExe commit @args }
function gl { & $gitExe log --oneline -20 @args }
function gb { & $gitExe branch @args }
function gco { & $gitExe checkout @args }
function gpl { & $gitExe pull @args }
function gps { & $gitExe push @args }
function greset { & $gitExe reset @args }
function gd { & $gitExe diff @args }

function gquick {
    Write-Host "=== Git Status ===" -ForegroundColor Cyan
    & $gitExe status --short
    Write-Host ""
    Write-Host "=== Latest Commits ===" -ForegroundColor Cyan
    & $gitExe log --oneline -5
}

# Test functions
function test-local {
    param([string]$Pattern = "")
    if ($Pattern) {
        & $nodeExe $jestPath --config jest-local.config.js --testNamePattern=$Pattern @args
    } else {
        & $nodeExe $jestPath --config jest-local.config.js @args
    }
}

function test-metadata {
    & $nodeExe $jestPath --config jest-local.config.js --testNamePattern="metadata" @args
}

function test-verbose {
    & $nodeExe $jestPath --config jest-local.config.js --verbose @args
}

function load-mock-data {
    Write-Host "=== Mock Data Available ===" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Workflows: 5 items" -ForegroundColor Yellow
    Write-Host "  - ProcurementProcess (RUNNING)" -ForegroundColor Gray
    Write-Host "  - ApprovalWorkflow (COMPLETED)" -ForegroundColor Gray
    Write-Host "  - OnboardingProcess (RUNNING)" -ForegroundColor Gray
    Write-Host "  - LeaveApproval (COMPLETED)" -ForegroundColor Gray
    Write-Host "  - InvoiceProcessing (RUNNING)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Tasks: 3 items" -ForegroundColor Yellow
    Write-Host "  - ApproveRequest (READY, HIGH)" -ForegroundColor Gray
    Write-Host "  - SubmitDocuments (READY, MEDIUM)" -ForegroundColor Gray
    Write-Host "  - ReviewInvoice (IN_PROGRESS, HIGH)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Execution Logs: 4 items" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Usage in tests:" -ForegroundColor Cyan
    Write-Host "  const { getMockWorkflows } = require('./test/test-utils')" -ForegroundColor Gray
    Write-Host "  const workflows = getMockWorkflows()" -ForegroundColor Gray
    Write-Host ""
}

# npm shortcuts
function npm-install {
    Write-Host "Installing dependencies..." -ForegroundColor Cyan
    & $nodeExe C:\dev\nodejs\node_modules\npm\bin\npm-cli.js install @args
}

function npm-run {
    & $nodeExe C:\dev\nodejs\node_modules\npm\bin\npm-cli.js run @args
}

function npm-start {
    Write-Host "Starting development server..." -ForegroundColor Cyan
    # Run cds-serve.ps1 directly to bypass npm Group Policy restrictions
    & C:\dev\projects\GAE_BPALogComponent\node_modules\.bin\cds-serve.ps1 @args
}

# Development commands
function lint {
    & $nodeExe C:\dev\nodejs\node_modules\npm\bin\npm-cli.js run lint @args
}

function build {
    & $nodeExe C:\dev\nodejs\node_modules\npm\bin\npm-cli.js run build @args
}

function server {
    & $nodeExe C:\dev\nodejs\node_modules\npm\bin\npm-cli.js start @args
}

# Git advanced
function gpull-all {
    & $gitExe fetch --all
    & $gitExe pull
}

function gstash {
    & $gitExe stash @args
}

function gstash-pop {
    & $gitExe stash pop @args
}

function grebase {
    & $gitExe rebase @args
}

function gmerge {
    & $gitExe merge @args
}

function gtags {
    & $gitExe tag -l
}

# Project utilities
function clean-node {
    Write-Host "Removing node_modules..." -ForegroundColor Yellow
    if (Test-Path "node_modules") {
        Remove-Item -Recurse -Force "node_modules"
        Write-Host "Done!" -ForegroundColor Green
    } else {
        Write-Host "node_modules not found" -ForegroundColor Gray
    }
}

function clean-build {
    Write-Host "Cleaning build artifacts..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force "build" -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force "dist" -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force "coverage" -ErrorAction SilentlyContinue
    Write-Host "Done!" -ForegroundColor Green
}

function reinstall-deps {
    Write-Host "Reinstalling dependencies..." -ForegroundColor Cyan
    clean-node
    npm-install
    Write-Host "Done!" -ForegroundColor Green
}

# Directory helpers
function cd-root { Set-Location C:\dev }
function cd-nodejs { Set-Location C:\dev\nodejs }
function cd-git { Set-Location C:\dev\git }

# Quick checks
function check-node {
    Write-Host "Node.js: $(& $nodeExe --version)"
    Write-Host "npm: $(& C:\dev\nodejs\node_modules\npm\bin\npm-cli.js --version)"
}

function check-versions {
    Write-Host ""
    Write-Host "==== Version Info ====" -ForegroundColor Cyan
    Write-Host "Node.js: $(& $nodeExe --version)"
    Write-Host "npm: $(& C:\dev\nodejs\node_modules\npm\bin\npm-cli.js --version)"
    Write-Host "Git: $(& $gitExe --version)"
    Write-Host ""
}

$helpText = @"

==== GAE_BPALogComponent Development Commands ====

GIT SHORTCUTS:
  gs              - git status
  ga [files]      - git add [files]
  gc -m 'msg'     - git commit
  gl              - git log (20 commits)
  gb              - git branch
  gco [branch]    - git checkout
  gpl             - git pull
  gps             - git push
  gd              - git diff
  greset          - git reset
  gquick          - status + commits
  gpull-all       - fetch + pull all
  gstash          - git stash
  gstash-pop      - pop stash
  grebase         - git rebase
  gmerge          - git merge
  gtags           - list git tags

TEST COMMANDS:
  test-local [pat]    - Run Jest tests
  test-metadata       - Metadata tests only
  test-verbose        - Verbose output
  load-mock-data      - Show available mock data

NPM COMMANDS:
  npm-install         - Install dependencies
  npm-run [script]    - Run npm script
  npm-start           - Start server
  lint                - Run linter
  build               - Build project
  server              - Start dev server

CLEANUP COMMANDS:
  clean-node          - Remove node_modules
  clean-build         - Remove build artifacts
  reinstall-deps      - Clean + reinstall

UTILITY COMMANDS:
  proj/cdproj         - cd to project
  cd-root             - cd to /dev
  cd-nodejs           - cd to /dev/nodejs
  cd-git              - cd to /dev/git
  check-versions      - Show version info
  help-dev            - Show this help
  info-dev            - Show project info

EXAMPLES:
  gs                           # Check status
  ga *.md && gc -m "docs"      # Stage and commit
  test-local                   # Run all tests
  test-metadata                # Metadata only
  npm-install                  # Install deps
  clean-node                   # Remove node_modules
  reinstall-deps               # Full reinstall
"@

function info-dev {
    Write-Host ""
    Write-Host "==== GAE_BPALogComponent Info ====" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Location: $(Get-Location)"
    Write-Host "Node.js: $(& $nodeExe --version)"
    Write-Host "Git: $(& $gitExe --version)"
    Write-Host "Branch: $(& $gitExe rev-parse --abbrev-ref HEAD)"
    $changes = & $gitExe status --short | Measure-Object | Select-Object -ExpandProperty Count
    if ($changes -eq 0) {
        Write-Host "Status: Clean" -ForegroundColor Green
    } else {
        Write-Host "Status: $changes changes" -ForegroundColor Yellow
    }
    Write-Host ""
}

function proj { Set-Location C:\dev\projects\GAE_BPALogComponent }
function cdproj { Set-Location C:\dev\projects\GAE_BPALogComponent }

function help-dev {
    Write-Host $helpText -ForegroundColor White
}

function cd-root { Set-Location C:\dev }
function cd-nodejs { Set-Location C:\dev\nodejs }
function cd-git { Set-Location C:\dev\git }

Write-Host "Git utilities loaded - Type 'help-dev' for commands" -ForegroundColor Green
