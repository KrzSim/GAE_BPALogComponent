# PowerShell Profile Setup Guide

## Overview

This guide shows how to automatically load Git utilities and development aliases every time you open PowerShell.

## Step 1: Find or Create Your PowerShell Profile

### Check if you have a profile:

```powershell
$PROFILE
```

This will output a path like:
```
C:\Users\YourUsername\Documents\PowerShell\profile.ps1
```

### Check if it exists:

```powershell
Test-Path $PROFILE
```

If it returns `False`, you need to create it.

## Step 2: Create PowerShell Profile (if needed)

```powershell
New-Item -Path (Split-Path $PROFILE) -ItemType Directory -Force
New-Item -Path $PROFILE -ItemType File -Force
```

## Step 3: Edit Your Profile

Open the profile file:

```powershell
notepad $PROFILE
# or use your preferred editor
# code $PROFILE  (VS Code)
```

## Step 4: Add This Content to Your Profile

Add this to your PowerShell profile:

```powershell
#=====================================
# GAE_BPALogComponent Development Setup
#=====================================

$projectPath = "C:\dev\projects\GAE_BPALogComponent"

# Load development utilities
if (Test-Path "$projectPath\.dev-utils.ps1") {
    . "$projectPath\.dev-utils.ps1"
}

# Set execution policy for current session if needed
if ((Get-ExecutionPolicy -Scope Process) -eq "Restricted") {
    Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
}

# Optional: Change to project directory on startup
Set-Alias -Name proj -Value { Set-Location $projectPath } -Force
Set-Alias -Name cdproj -Value { Set-Location $projectPath } -Force

# Optional: Add a startup message
Write-Host ""
Write-Host "PowerShell Profile Loaded - GAE_BPALogComponent Ready" -ForegroundColor Green
Write-Host "Type 'help-dev' for available commands" -ForegroundColor Gray
Write-Host ""
```

## Step 5: Reload Your Profile

Close and reopen PowerShell, or run:

```powershell
. $PROFILE
```

## Step 6: Verify It Works

You should see the green startup message and the utilities should be loaded:

```powershell
help-dev     # Shows all available commands
info-dev     # Shows project information
gs           # Should work (git status)
```

## Complete Profile Example

Here's a complete PowerShell profile with extra features:

```powershell
#=====================================
# PowerShell Profile Configuration
#=====================================

# PSReadLine Options
$PSReadLineOptions = @{
    EditMode = "Emacs"
    HistoryNoDuplicates = $true
    HistorySearchCursorMovesToEnd = $true
    Colors = @{
        "Command" = '#87CEEB'
        "Parameter" = '#FFB6C1'
        "String" = '#90EE90'
    }
}

Set-PSReadLineKeyHandler -Key UpArrow -Function HistorySearchBackward
Set-PSReadLineKeyHandler -Key DownArrow -Function HistorySearchForward

#=====================================
# GAE_BPALogComponent Development Setup
#=====================================

$projectPath = "C:\dev\projects\GAE_BPALogComponent"

# Load development utilities
if (Test-Path "$projectPath\.dev-utils.ps1") {
    . "$projectPath\.dev-utils.ps1"
    $devUtilitiesLoaded = $true
}

# Set execution policy
if ((Get-ExecutionPolicy -Scope Process) -eq "Restricted") {
    Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
}

# Aliases and shortcuts
Set-Alias -Name proj -Value { Set-Location $projectPath } -Force
Set-Alias -Name cdproj -Value { Set-Location $projectPath } -Force
Set-Alias -Name dev -Value { Set-Location $projectPath } -Force

# Additional useful functions
function Invoke-GitCleanup {
    Write-Host "Cleaning up git..." -ForegroundColor Cyan
    & "C:\dev\git\cmd\git.exe" gc --prune=now
    & "C:\dev\git\cmd\git.exe" reflog expire --all --expire=now
    Write-Host "Done!" -ForegroundColor Green
}
Set-Alias -Name gc-cleanup -Value Invoke-GitCleanup

# Startup Message
Write-Host ""
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  PowerShell Profile Loaded" -ForegroundColor Cyan
Write-Host "  GAE_BPALogComponent Ready" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

if ($devUtilitiesLoaded) {
    Write-Host "✓ Development utilities loaded" -ForegroundColor Green
    Write-Host "  Type 'help-dev' for commands or 'info-dev' for project info" -ForegroundColor Gray
} else {
    Write-Host "✗ Could not load development utilities" -ForegroundColor Red
}

Write-Host ""
```

## Troubleshooting

### "Cannot be loaded because running scripts is disabled"

If you get this error, run:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

This allows scripts signed by trusted publishers to run. It's safer than `Bypass`.

### Profile not loading

Check if it exists:

```powershell
Test-Path $PROFILE
Get-Content $PROFILE
```

Reload manually:

```powershell
. $PROFILE
```

### View the profile location

```powershell
code $PROFILE         # Open in VS Code
notepad $PROFILE      # Open in Notepad
Write-Host $PROFILE   # Just show the path
```

## All-in-One Setup Command

Copy and paste this single command to set up everything at once:

```powershell
$profile_content = @"
# GAE_BPALogComponent Development Setup
`$projectPath = "C:\dev\projects\GAE_BPALogComponent"
if (Test-Path "`$projectPath\.dev-utils.ps1") {
    . "`$projectPath\.dev-utils.ps1"
}
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
Write-Host "PowerShell Profile Loaded - Type 'help-dev' for commands" -ForegroundColor Green
"@

New-Item -Path (Split-Path $PROFILE) -ItemType Directory -Force
Add-Content -Path $PROFILE -Value $profile_content
Write-Host "Profile updated! Restart PowerShell or run: . `$PROFILE"
```

## Quick Reference

Once your profile is loaded:

| Command | What it does |
|---------|------------|
| `help-dev` | Show all development commands |
| `info-dev` | Show project information |
| `gs` | git status |
| `ga .` | git add all files |
| `gc -m "msg"` | git commit |
| `gquick` | git status + recent commits |
| `test-local` | Run Jest tests |
| `test-metadata` | Run metadata test only |
| `proj` | cd to project directory |

## Next Steps

1. Save your profile changes
2. Restart PowerShell
3. Verify with `help-dev`
4. Start using the shortcuts!

For more information, see:
- [GIT_SETUP_GUIDE.md](GIT_SETUP_GUIDE.md)
- [LOCAL_TESTING_GUIDE.md](LOCAL_TESTING_GUIDE.md)
- [QUICK_START.txt](QUICK_START.txt)
