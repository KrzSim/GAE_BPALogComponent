/**
 * SQLite Database Seeding
 * Populates the SQLite database with mock data for local testing
 * This runs automatically when the application starts
 */

const cds = require('@sap/cds');

async function seedLocalData() {
  try {
    console.log('🌱 Starting SQLite database seeding...');

    // Connect to the database
    const db = cds.db;
    
    // Get entity definitions
    const {
      WFHeaderRawDB,
      WFAttributesRawDB,
      WFContextRawDB,
      WFExecutionLogsRawDB,
      TSHeaderRawDB,
      TSAttributesRawDB,
      TSContextRawDB
    } = cds.entities('bpamon.db');

    // Check if data already exists
    try {
      const existing = await SELECT.one.from(WFHeaderRawDB);
      if (existing) {
        console.log('✓ Database already populated, skipping seed');
        return true;
      }
    } catch (e) {
      console.log('ℹ Database empty, proceeding with seed');
    }

    // Workflows (Raw)
    const workflows = [
      {
        id: '1',
        definitionId: 'ProcurementProcess',
        definitionVersion: '1.0.1',
        subject: 'Purchase Order PO-2024-001',
        status: 'RUNNING',
        businessKey: 'PO_2024_001',
        startedAt: new Date('2024-01-15T09:30:00Z'),
        createdInDbAt: new Date('2024-01-15T09:30:00Z'),
        updatedInDbAt: new Date('2024-01-19T14:25:00Z'),
        parentWorkflowId: null,
        rootWorkflowId: '1',
        orgRawResponse: JSON.stringify({
          id: '1',
          definitionId: 'ProcurementProcess',
          subject: 'Purchase Order PO-2024-001',
          status: 'RUNNING',
          businessKey: 'PO_2024_001'
        })
      },
      {
        id: '2',
        definitionId: 'ApprovalWorkflow',
        definitionVersion: '2.0.0',
        subject: 'Expense Report ER-2024-105',
        status: 'COMPLETED',
        businessKey: 'ER_2024_105',
        startedAt: new Date('2024-01-10T14:20:00Z'),
        createdInDbAt: new Date('2024-01-10T14:20:00Z'),
        updatedInDbAt: new Date('2024-01-16T16:45:00Z'),
        parentWorkflowId: null,
        rootWorkflowId: '2',
        orgRawResponse: JSON.stringify({
          id: '2',
          definitionId: 'ApprovalWorkflow',
          subject: 'Expense Report ER-2024-105',
          status: 'COMPLETED'
        })
      },
      {
        id: '3',
        definitionId: 'OnboardingProcess',
        definitionVersion: '1.5.2',
        subject: 'Employee Onboarding - John Smith',
        status: 'RUNNING',
        businessKey: 'EMP_2024_1001',
        startedAt: new Date('2024-01-20T08:00:00Z'),
        createdInDbAt: new Date('2024-01-20T08:00:00Z'),
        updatedInDbAt: new Date('2024-01-20T12:00:00Z'),
        parentWorkflowId: null,
        rootWorkflowId: '3',
        orgRawResponse: JSON.stringify({
          id: '3',
          definitionId: 'OnboardingProcess',
          subject: 'Employee Onboarding - John Smith',
          status: 'RUNNING'
        })
      },
      {
        id: '4',
        definitionId: 'LeaveApproval',
        definitionVersion: '3.1.0',
        subject: 'Leave Request - Q3 Vacation',
        status: 'COMPLETED',
        businessKey: 'LEAVE_2024_456',
        startedAt: new Date('2024-01-05T10:15:00Z'),
        createdInDbAt: new Date('2024-01-05T10:15:00Z'),
        updatedInDbAt: new Date('2024-01-12T17:30:00Z'),
        parentWorkflowId: null,
        rootWorkflowId: '4',
        orgRawResponse: JSON.stringify({
          id: '4',
          definitionId: 'LeaveApproval',
          subject: 'Leave Request - Q3 Vacation',
          status: 'COMPLETED'
        })
      },
      {
        id: '5',
        definitionId: 'InvoiceProcessing',
        definitionVersion: '2.2.1',
        subject: 'Invoice INV-2024-0892 Processing',
        status: 'RUNNING',
        businessKey: 'INV_2024_892',
        startedAt: new Date('2024-01-18T11:45:00Z'),
        createdInDbAt: new Date('2024-01-18T11:45:00Z'),
        updatedInDbAt: new Date('2024-01-19T09:20:00Z'),
        parentWorkflowId: null,
        rootWorkflowId: '5',
        orgRawResponse: JSON.stringify({
          id: '5',
          definitionId: 'InvoiceProcessing',
          subject: 'Invoice INV-2024-0892 Processing',
          status: 'RUNNING'
        })
      }
    ];

    await INSERT.into(WFHeaderRawDB).entries(workflows);
    console.log(`✓ Inserted ${workflows.length} workflows into SQLite`);

    // Tasks (Raw)
    const tasks = [
      {
        id: 'task-001',
        activityId: 'form_procurement_1',
        definitionId: 'ProcurementProcess',
        definitionVersion: '1.0.1',
        description: 'Fill in purchase order details',
        subject: 'PO Form Submission',
        status: 'READY',
        processor: 'David',
        workflowInstanceId: '1',
        workflowDefinitionId: '456',
        workflow_ID: '1',
        createdAt: new Date('2024-01-15T09:35:00Z'),
        dueDate: new Date('2024-01-17T17:00:00Z'),
        priority: 'HIGH'
      },
      {
        id: 'task-002',
        activityId: 'approval_manager',
        definitionId: 'ApprovalWorkflow',
        definitionVersion: '2.0.0',
        description: 'Manager approval for expense report',
        subject: 'Expense Approval',
        status: 'COMPLETED',
        processor: 'Sarah',
        workflowInstanceId: '2',
        workflowDefinitionId: '457',
        workflow_ID: '2',
        createdAt: new Date('2024-01-10T14:25:00Z'),
        dueDate: new Date('2024-01-15T17:00:00Z'),
        priority: 'MEDIUM'
      },
      {
        id: 'task-003',
        activityId: 'form_onboarding_info',
        definitionId: 'OnboardingProcess',
        definitionVersion: '1.5.2',
        description: 'Enter new employee information',
        subject: 'Employee Information Form',
        status: 'IN_PROGRESS',
        processor: 'Alice',
        workflowInstanceId: '3',
        workflowDefinitionId: '458',
        workflow_ID: '3',
        createdAt: new Date('2024-01-20T08:05:00Z'),
        dueDate: new Date('2024-01-22T17:00:00Z'),
        priority: 'HIGH'
      },
      {
        id: 'task-004',
        activityId: 'approval_hr',
        definitionId: 'OnboardingProcess',
        definitionVersion: '1.5.2',
        description: 'HR review and approval',
        subject: 'HR Approval',
        status: 'READY',
        processor: 'Maria',
        workflowInstanceId: '3',
        workflowDefinitionId: '458',
        workflow_ID: '3',
        createdAt: new Date('2024-01-20T10:00:00Z'),
        dueDate: new Date('2024-01-24T17:00:00Z'),
        priority: 'MEDIUM'
      },
      {
        id: 'task-005',
        activityId: 'form_invoice_details',
        definitionId: 'InvoiceProcessing',
        definitionVersion: '2.2.1',
        description: 'Enter invoice details',
        subject: 'Invoice Details Form',
        status: 'IN_PROGRESS',
        processor: 'Kevin',
        workflowInstanceId: '5',
        workflowDefinitionId: '460',
        workflow_ID: '5',
        createdAt: new Date('2024-01-18T12:00:00Z'),
        dueDate: new Date('2024-01-20T17:00:00Z'),
        priority: 'HIGH'
      }
    ];

    await INSERT.into(TSHeaderRawDB).entries(tasks);
    console.log(`✓ Inserted ${tasks.length} tasks into SQLite`);

    // Execution Logs
    const logs = [
      {
        id: 'log-001',
        workflow_ID: '1',
        timestamp: new Date('2024-01-15T09:30:00Z'),
        logLevel: 'INFO',
        message: 'Workflow started: ProcurementProcess'
      },
      {
        id: 'log-002',
        workflow_ID: '1',
        timestamp: new Date('2024-01-15T09:35:00Z'),
        logLevel: 'INFO',
        message: 'Task assigned to David'
      },
      {
        id: 'log-003',
        workflow_ID: '2',
        timestamp: new Date('2024-01-10T14:20:00Z'),
        logLevel: 'INFO',
        message: 'Workflow started: ApprovalWorkflow'
      },
      {
        id: 'log-004',
        workflow_ID: '2',
        timestamp: new Date('2024-01-16T16:45:00Z'),
        logLevel: 'INFO',
        message: 'Workflow completed successfully'
      }
    ];

    await INSERT.into(WFExecutionLogsRawDB).entries(logs);
    console.log(`✓ Inserted ${logs.length} execution logs into SQLite`);

    console.log('✅ SQLite database seeding completed successfully!');
    console.log('📁 Database file: ./db.sqlite');
    return true;

  } catch (error) {
    console.error('❌ Error seeding SQLite database:', error.message);
    console.error('Stack:', error.stack);
    return false;
  }
}

module.exports = { seedLocalData };
