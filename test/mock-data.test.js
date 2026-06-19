/**
 * Example test using mock data
 * This demonstrates how to use the mock data loaded from test/mock-data.json
 */

const { getMockWorkflows, getMockTasks, getMockExecutionLogs, getMockWorkflowById } = require('./test-utils')

describe('Mock Data Tests', () => {
  describe('Workflows', () => {
    it('should load mock workflows', () => {
      const workflows = getMockWorkflows()
      expect(workflows).toBeDefined()
      expect(workflows.length).toBeGreaterThan(0)
      expect(workflows[0]).toHaveProperty('id')
      expect(workflows[0]).toHaveProperty('definitionId')
      expect(workflows[0]).toHaveProperty('status')
    })

    it('should get specific workflow by ID', () => {
      const workflow = getMockWorkflowById('1')
      expect(workflow).toBeDefined()
      expect(workflow.id).toBe('1')
      expect(workflow.businessKey).toBe('PO_2024_001')
    })

    it('should return only running workflows when filtered', () => {
      const allWorkflows = getMockWorkflows()
      const runningWorkflows = allWorkflows.filter(w => w.status === 'RUNNING')
      expect(runningWorkflows.length).toBeGreaterThan(0)
    })
  })

  describe('Tasks', () => {
    it('should load mock tasks', () => {
      const tasks = getMockTasks()
      expect(tasks).toBeDefined()
      expect(tasks.length).toBeGreaterThan(0)
      expect(tasks[0]).toHaveProperty('workflowId')
      expect(tasks[0]).toHaveProperty('taskDefinitionId')
      expect(tasks[0]).toHaveProperty('status')
    })

    it('should filter tasks by workflow ID', () => {
      const tasks = getMockTasks('1')
      expect(Array.isArray(tasks)).toBe(true)
      tasks.forEach(task => {
        expect(task.workflowId).toBe('1')
      })
    })
  })

  describe('Execution Logs', () => {
    it('should load mock execution logs', () => {
      const logs = getMockExecutionLogs()
      expect(logs).toBeDefined()
      expect(logs.length).toBeGreaterThan(0)
      expect(logs[0]).toHaveProperty('workflowId')
      expect(logs[0]).toHaveProperty('timestamp')
      expect(logs[0]).toHaveProperty('message')
    })

    it('should filter logs by workflow ID', () => {
      const logs = getMockExecutionLogs('2')
      expect(Array.isArray(logs)).toBe(true)
      logs.forEach(log => {
        expect(log.workflowId).toBe('2')
      })
    })
  })
})
