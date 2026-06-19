# Local Testing Setup for GAE_BPALogComponent

This guide explains how to set up and run tests locally for the GAE_BPALogComponent project in VS Code.

## Prerequisites

- VS Code installed
- Local Node.js installation available at `c:\dev\nodejs`
- Project already cloned and open in VS Code

## Quick Start

### Option 1: Automated Setup (Recommended)

Run the setup script to automatically configure your environment and install dependencies:

```powershell
.\setup-local-dev.ps1
```

This script will:
- Verify Node.js installation
- Install npm dependencies
- Display available commands

### Option 2: Manual Setup

1. **Update NODE_PATH Environment:**
   ```powershell
   $env:PATH = "c:\dev\nodejs;$env:PATH"
   ```

2. **Install Dependencies:**
   ```powershell
   npm install
   ```

## Running Tests in VS Code

### Quick Test Execution

Use the **Command Palette** (Ctrl+Shift+P) and search for "Run Task":

- **Test: Development (Jest - Silent)** - Recommended for quick testing
- **Test: Jest Verbose** - Tests with detailed output
- **Test: Jest (Silent)** - Simple Jest runner
- **Test: Hybrid Profile** - Tests with hybrid SAP configuration

### Available Test Commands

| Command | Purpose | Output |
|---------|---------|--------|
| `npm run test:development` | Development testing | Silent, text coverage |
| `npm run jest` | Basic Jest | Silent |
| `npm run jest:loud` | Jest with details | Verbose |
| `npm run test:hybrid` | Hybrid profile testing | Silent |
| `npm run test:hybrid-loud` | Hybrid with details | Verbose |
| `npm run test:ci` | CI/CD testing | Full output |

### Debug Testing in VS Code

1. Open **Run and Debug** (Ctrl+Shift+D)
2. Select a configuration:
   - **Jest: Development Test** - Development test with debugging
   - **Jest: All Tests (Debug)** - Run all tests with debugger
3. Press **F5** or click the play button to start debugging

### Running Tests from Terminal

In VS Code's integrated terminal:

```powershell
# Development tests
npm run test:development

# Verbose output
npm run jest:loud

# Hybrid profile
npm run test:hybrid
```

## Available Tasks

All available VS Code tasks can be found in `.vscode/tasks.json`:

- **npm install** - Install/update dependencies
- **cds watch** - Start CDS development server with hot reload
- **cds serve** - Start CDS production server
- **Test tasks** - Multiple testing options
- **Lint** - Run ESLint

## Development Server

To start the development server with CDS:

1. Press **Ctrl+Shift+B** (runs default build task: cds watch)
2. Or use Command Palette → "Run Task" → "cds watch"
3. Server will start with hot-reload enabled

## Project Structure

- **`test/`** - Jest test files
- **`srv/`** - Service implementation and handlers
- **`app/`** - UI5 applications
- **`db/`** - Database schema and data
- **`package.json`** - Dependencies and scripts

## Test Files

The main test file is:
- **`test/baplogtransfer.test.js`** - OData service tests

Tests are written using:
- **Jest** - Test framework
- **Chai** - Assertion library
- **SAP CDS Test API** - OData testing utilities

## Troubleshooting

### Node.js not found
- Verify Node.js is installed at `c:\dev\nodejs`
- Check that `c:\dev\nodejs` contains `node.exe` and `npm.cmd`
- Run setup script again: `.\setup-local-dev.ps1`

### NPM install fails
- Delete `node_modules` folder: `rm -r node_modules`
- Clear npm cache: `npm cache clean --force`
- Try install again: `npm install`

### Tests fail with CDS errors
- Ensure you've run `npm install` first
- Try: `npm run test:development` for development-specific testing

### Port already in use
- Kill the process using port 4004: `netstat -ano | findstr 4004`
- Or choose a different port: `cds serve --port 4005`

## Environment Configuration

The project uses `.env` and `.cdsrc.json` for configuration:

- **`.env`** - Environment variables
- **`.cdsrc.json`** - CDS runtime configuration
- Profile: Development uses SQLite, Production uses HANA

## Additional Resources

- [SAP CAP Documentation](https://cap.cloud.sap/)
- [Jest Testing Documentation](https://jestjs.io/)
- [CDS CLI Reference](https://cap.cloud.sap/docs/get-started/cli)

---

For more information, check the main [README.md](./README.md) and [mta.yaml](./mta.yaml) for deployment details.
