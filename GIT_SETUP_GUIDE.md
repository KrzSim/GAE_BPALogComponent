# Git & Development Setup Guide

This project includes Git integration and development utilities for easy command-line access.

## Git Configuration

### Portable Git Installation
- **Location**: `C:\dev\git`
- **Version**: 2.54.0.windows.1
- **Configured in VS Code**: Yes (via `.vscode/settings.json`)

### Using Git in Terminal

**Directly with portable Git:**
```powershell
C:\dev\git\cmd\git.exe status
C:\dev\git\cmd\git.exe add .
C:\dev\git\cmd\git.exe commit -m "message"
```

**Or add to your PowerShell profile for shortcuts:**

Add this line to your PowerShell profile:
```powershell
. "C:\dev\projects\GAE_BPALogComponent\.dev-utils.ps1"
```

Then reload PowerShell and you'll have powerful shortcuts!

## PowerShell Utilities

### Enable Script Execution (One-Time Setup)

Due to group policy restrictions, you need to enable script execution first:

```powershell
# For current session only (temporary):
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process

# Or unblock the specific script:
Unblock-File C:\dev\projects\GAE_BPALogComponent\.dev-utils.ps1
```

### Load the utilities in your PowerShell session:

```powershell
# From project directory
. .\.dev-utils.ps1

# Or from anywhere
. C:\dev\projects\GAE_BPALogComponent\.dev-utils.ps1
```

### Git Shortcuts

Once loaded, use these quick commands:

| Command | What It Does | Example |
|---------|-------------|---------|
| `gs` | git status | `gs` |
| `ga` | git add | `ga .` or `ga *.md` |
| `gc` | git commit | `gc -m "Fix: update tests"` |
| `gl` | git log (last 20) | `gl` |
| `gb` | git branch | `gb -a` |
| `gco` | git checkout | `gco develop` |
| `gpl` | git pull | `gpl` |
| `gps` | git push | `gps` |
| `gd` | git diff | `gd main` |
| `greset` | git reset | `greset file.js` |
| `gquick` | status + log | `gquick` |

### Test Shortcuts

| Command | What It Does | Example |
|---------|-------------|---------|
| `test-local` | Run all Jest tests | `test-local` |
| `test-local -pattern` | Run tests matching pattern | `test-local metadata` |
| `test-metadata` | Run metadata tests only | `test-metadata` |
| `test-verbose` | Run tests with details | `test-verbose` |

### Utility Functions

| Command | What It Does |
|---------|-------------|
| `help-dev` | Show all available commands |
| `info-dev` | Show project info (Node, Git, Branch, Status) |
| `proj` | Quick cd to project directory |
| `cdproj` | Alternative to `proj` |

## Quick Start Examples

### Check status and recent commits
```powershell
. .\.dev-utils.ps1
gquick
```

**Output:**
```
=== Git Status ===
M .gitignore
M .vscode/settings.json
?? .dev-utils.ps1

=== Latest Commits ===
a1b2c3d Fix: add git support
d4e5f6g docs: update readme
h7i8j9k feat: local testing
```

### Make changes and commit
```powershell
gs                          # Check status
ga *.md                     # Stage markdown files
gc -m "docs: update guide"  # Commit
gps                         # Push to remote
```

### Run tests
```powershell
test-local                      # Run all tests
test-metadata                   # Run passing metadata test only
test-verbose                    # Detailed output
gl                              # View commit history
```

### Create and switch branches
```powershell
gb                          # List branches
gco -b feature/new-feature  # Create & checkout new branch
# ... make changes ...
gs                          # Check status
ga .                        # Stage changes
gc -m "feat: add feature"   # Commit
gps -u origin feature/new-feature  # Push to remote
```

## Set Up Permanent PowerShell Profile

To load utilities automatically every time you open PowerShell:

### 1. Find or create your PowerShell profile

```powershell
$PROFILE
# Example output: C:\Users\YourUsername\Documents\PowerShell\profile.ps1
```

### 2. Create the profile directory if needed

```powershell
New-Item -Path (Split-Path $PROFILE) -ItemType Directory -Force
```

### 3. Add this line to your profile

```powershell
# Development utilities for GAE_BPALogComponent
if (Test-Path "C:\dev\projects\GAE_BPALogComponent\.dev-utils.ps1") {
    . "C:\dev\projects\GAE_BPALogComponent\.dev-utils.ps1"
}
```

### 4. Reload your profile

```powershell
. $PROFILE
```

### 5. Verify it works

```powershell
help-dev
info-dev
```

## Git Workflow

### Basic workflow
```powershell
# 1. Make sure you're on the right branch
gco develop

# 2. Pull latest changes
gpl

# 3. Create a feature branch
gco -b feature/my-feature

# 4. Make changes and commit
# ... edit files ...
gs                          # Check what changed
ga .                        # Stage all changes
gc -m "feat: describe feature"

# 5. Push your branch
gps -u origin feature/my-feature

# 6. View your commits
gl
```

### Typical workflow with tests
```powershell
proj                        # Go to project
. .\.dev-utils.ps1         # Load utilities (if not in profile)
gco develop                # Checkout develop
gpl                        # Pull latest

# Make changes
gquick                      # Quick status check
test-local                 # Run tests
test-metadata              # Or test specific area

# Commit changes
ga .
gc -m "feat: description"
gps
```

## Troubleshooting

### Git command not found
**Solution**: Make sure to run from project directory or source `.dev-utils.ps1`:
```powershell
cd C:\dev\projects\GAE_BPALogComponent
. .\.dev-utils.ps1
gs
```

### "This program is blocked by group policy"
**Note**: PowerShell scripts are preferred over batch files due to group policy restrictions.

### Tests timeout
**Expected**: The "WF API Raw live data" test times out because it requires external API binding. Use:
```powershell
test-metadata    # Run only the passing metadata test
```

## Additional Resources

- See [LOCAL_TESTING_GUIDE.md](./LOCAL_TESTING_GUIDE.md) for testing details
- See [QUICK_START.txt](./QUICK_START.txt) for quick reference
- Git docs: https://git-scm.com/book/en/v2
- Project README: [README.md](./README.md)
