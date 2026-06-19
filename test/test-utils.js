/**
 * Local Development Test Setup
 * This provides a testing environment that doesn't require native SQLite compilation
 * Useful for environments with group policy restrictions
 */

const cds = require('@sap/cds')

// In-memory mock data - loaded once at startup
const MOCK_DATA = {
  workflows: [
    {
      id: "1",
      definitionId: "ProcurementProcess",
      definitionVersion: "1.0.1",
      subject: "Purchase Order PO-2024-001",
      status: "RUNNING",
      businessKey: "PO_2024_001",
      startedAt: "2024-01-15T09:30:00Z",
      createdAt: "2024-01-15T09:30:00Z"
    },
    {
      id: "2",
      definitionId: "ApprovalWorkflow",
      definitionVersion: "2.0.0",
      subject: "Expense Report ER-2024-105",
      status: "COMPLETED",
      businessKey: "ER_2024_105",
      startedAt: "2024-01-10T14:20:00Z",
      createdAt: "2024-01-10T14:20:00Z"
    },
    {
      id: "3",
      definitionId: "OnboardingProcess",
      definitionVersion: "1.5.2",
      subject: "Employee Onboarding - John Smith",
      status: "RUNNING",
      businessKey: "EMP_2024_1001",
      startedAt: "2024-01-20T08:00:00Z",
      createdAt: "2024-01-20T08:00:00Z"
    },
    {
      id: "4",
      definitionId: "LeaveApproval",
      definitionVersion: "3.1.0",
      subject: "Leave Request - Q3 Vacation",
      status: "COMPLETED",
      businessKey: "LEAVE_2024_456",
      startedAt: "2024-01-05T10:15:00Z",
      createdAt: "2024-01-05T10:15:00Z"
    },
    {
      id: "5",
      definitionId: "InvoiceProcessing",
      definitionVersion: "2.2.1",
      subject: "Invoice INV-2024-0892 Processing",
      status: "RUNNING",
      businessKey: "INV_2024_892",
      startedAt: "2024-01-18T11:45:00Z",
      createdAt: "2024-01-18T11:45:00Z"
    }
  ],
  tasks: [
    {
      id: "task-1",
      workflowId: "1",
      taskDefinitionId: "ApproveRequest",
      subject: "Approve Purchase Order",
      status: "READY",
      priority: "HIGH",
      createdAt: "2024-01-15T09:35:00Z"
    },
    {
      id: "task-2",
      workflowId: "3",
      taskDefinitionId: "SubmitDocuments",
      subject: "Submit Required Documents",
      status: "READY",
      priority: "MEDIUM",
      createdAt: "2024-01-20T08:05:00Z"
    },
    {
      id: "task-3",
      workflowId: "5",
      taskDefinitionId: "ReviewInvoice",
      subject: "Review Invoice Details",
      status: "IN_PROGRESS",
      priority: "HIGH",
      createdAt: "2024-01-18T12:00:00Z"
    }
  ],
  executionLogs: [
    {
      id: "log-1",
      workflowId: "1",
      timestamp: "2024-01-15T09:30:00Z",
      logLevel: "INFO",
      message: "Workflow started",
      stepId: "start"
    },
    {
      id: "log-2",
      workflowId: "1",
      timestamp: "2024-01-15T09:35:00Z",
      logLevel: "INFO",
      message: "Task assigned to approver",
      stepId: "assign_task"
    },
    {
      id: "log-3",
      workflowId: "2",
      timestamp: "2024-01-10T14:20:00Z",
      logLevel: "INFO",
      message: "Workflow started",
      stepId: "start"
    },
    {
      id: "log-4",
      workflowId: "2",
      timestamp: "2024-01-16T16:45:00Z",
      logLevel: "INFO",
      message: "Workflow completed successfully",
      stepId: "end"
    }
  ]
}

// Start test server without database
async function getTestInstance() {
  const csn = cds.model
  
  // Create a test instance that doesn't require database binding
  const test = cds.test()
  
  return test
}

/**
 * Load mock data from in-memory store (no file I/O)
 * @returns {Object} Mock data containing workflows, tasks, and execution logs
 */
function loadMockData() {
  return MOCK_DATA
}

/**
 * Get mock workflows
 * @param {string} [id] - Optional workflow ID to filter
 * @returns {Array} Array of mock workflows
 */
function getMockWorkflows(id = null) {
  if (id) {
    return MOCK_DATA.workflows.filter(w => w.id === id)
  }
  return MOCK_DATA.workflows
}

/**
 * Get mock tasks
 * @param {string} [workflowId] - Optional workflow ID to filter tasks
 * @returns {Array} Array of mock tasks
 */
function getMockTasks(workflowId = null) {
  if (workflowId) {
    return MOCK_DATA.tasks.filter(t => t.workflowId === workflowId)
  }
  return MOCK_DATA.tasks
}

/**
 * Get mock execution logs
 * @param {string} [workflowId] - Optional workflow ID to filter logs
 * @returns {Array} Array of mock execution logs
 */
function getMockExecutionLogs(workflowId = null) {
  if (workflowId) {
    return MOCK_DATA.executionLogs.filter(l => l.workflowId === workflowId)
  }
  return MOCK_DATA.executionLogs
}

/**
 * Get a single mock workflow
 * @param {string} id - Workflow ID
 * @returns {Object|null} Mock workflow or null if not found
 */
function getMockWorkflowById(id) {
  const workflows = getMockWorkflows(id)
  return workflows.length > 0 ? workflows[0] : null
}

module.exports = {
  getTestInstance,
  loadMockData,
  getMockWorkflows,
  getMockTasks,
  getMockExecutionLogs,
  getMockWorkflowById,
  MOCK_DATA
}
