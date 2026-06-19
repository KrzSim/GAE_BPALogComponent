# Mock Data Setup Guide

This guide explains how to use the mock data for local testing of the GAE_BPALogComponent application.

## Overview

Mock data has been added to help you test the application locally without requiring a full database setup. The mock data includes:

- **5 Workflow instances** with different statuses (RUNNING, COMPLETED, SUSPENDED)
- **3 Task instances** with various priority levels
- **4 Execution logs** tracking workflow activity

## Files Added

1. **`test/mock-data.json`** - Contains all mock data in JSON format
2. **`test/test-utils.js`** - Updated with mock data loading functions
3. **`test/mock-data.test.js`** - Example tests demonstrating mock data usage
4. **`.dev-utils.ps1`** - New `load-mock-data` command to view mock data

## Using Mock Data in PowerShell

### Load and Display Mock Data

```powershell
load-mock-data
```

This command will:
- Load the mock data from `test/mock-data.json`
- Display statistics (workflow count, task count, log count)
- Show a sample table of the workflows

### Run Tests with Mock Data

```powershell
test-local
```

This runs all Jest tests, which will have access to the mock data functions.

```powershell
test-metadata
```

Runs only metadata-related tests.

## Using Mock Data in Tests

The `test-utils.js` module provides several functions to access mock data:

### Load All Mock Data

```javascript
const { loadMockData } = require('./test-utils')

const data = loadMockData()
console.log(data.workflows)  // Array of workflows
console.log(data.tasks)      // Array of tasks
console.log(data.executionLogs)  // Array of logs
```

### Get Workflows

```javascript
const { getMockWorkflows, getMockWorkflowById } = require('./test-utils')

// Get all workflows
const allWorkflows = getMockWorkflows()

// Get specific workflow by ID
const workflow = getMockWorkflowById('1')  // Returns workflow with id='1'

// Filter workflows manually
const runningWorkflows = allWorkflows.filter(w => w.status === 'RUNNING')
```

### Get Tasks

```javascript
const { getMockTasks } = require('./test-utils')

// Get all tasks
const allTasks = getMockTasks()

// Get tasks for specific workflow
const workflowTasks = getMockTasks('1')
```

### Get Execution Logs

```javascript
const { getMockExecutionLogs } = require('./test-utils')

// Get all execution logs
const allLogs = getMockExecutionLogs()

// Get logs for specific workflow
const workflowLogs = getMockExecutionLogs('1')
```

## Example Test

See `test/mock-data.test.js` for a complete example showing how to use mock data in tests:

```javascript
const { getMockWorkflows } = require('./test-utils')

describe('Mock Data Tests', () => {
  it('should load mock workflows', () => {
    const workflows = getMockWorkflows()
    expect(workflows).toBeDefined()
    expect(workflows.length).toBeGreaterThan(0)
  })
})
```

## Adding More Mock Data

To add more mock data:

1. Edit `test/mock-data.json`
2. Add entries to the relevant array (workflows, tasks, or executionLogs)
3. Follow the existing data structure
4. Run `load-mock-data` to verify the data loads correctly

## Test Data Structure

### Workflow

```json
{
  "id": "string",
  "definitionId": "string",
  "definitionVersion": "string",
  "subject": "string",
  "status": "RUNNING|COMPLETED|SUSPENDED",
  "businessKey": "string",
  "startedAt": "ISO 8601 timestamp",
  "createdAt": "ISO 8601 timestamp"
}
```

### Task

```json
{
  "id": "string",
  "workflowId": "string",
  "taskDefinitionId": "string",
  "subject": "string",
  "status": "READY|IN_PROGRESS|COMPLETED",
  "priority": "HIGH|MEDIUM|LOW",
  "createdAt": "ISO 8601 timestamp"
}
```

### Execution Log

```json
{
  "id": "string",
  "workflowId": "string",
  "timestamp": "ISO 8601 timestamp",
  "logLevel": "INFO|WARNING|ERROR",
  "message": "string",
  "stepId": "string"
}
```

## Running Tests Locally

```powershell
# Run all tests
test-local

# Run tests matching a pattern
test-local "metadata"

# Run tests with verbose output
test-verbose

# Run only the mock data tests
test-local "Mock Data"
```

## Tips

- Mock data is loaded fresh from the JSON file on each call, so changes to the file are reflected immediately
- The mock data is suitable for unit tests and integration tests that don't require database persistence
- For more complex scenarios, consider extending the mock data or creating fixtures per test suite
- To reset to default mock data, simply run `git checkout test/mock-data.json`

## Troubleshooting

### Mock data not loading

- Verify `test/mock-data.json` exists and is valid JSON
- Check the error message from `load-mock-data` command
- Run `test-local "Mock Data"` to see if the test file can load the data

### Test failures with mock data

- Ensure mock data structure matches what your tests expect
- Review the example test in `test/mock-data.test.js`
- Check that the mock data IDs are consistent across related entities
