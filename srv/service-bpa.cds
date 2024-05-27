using { bpamonitor.db as db } from '../db/schema';
//using { Workflow as external } from './external/SPA_Workflow_Runtime_API_spec';


service customBpaMonitor @(path: '/odata/bpa/customBpaMonitor')
{

    // *** RAW DATA Live API Read exposure *** 
    entity WorkflowInstanceRawLive as projection on db.WorkflowInstanceRawLive;
    entity TaskInstanceRawLive as projection on db.TaskInstanceRawLive;

    @open
    entity WorkflowInstanceContextRawLive as projection on db.WorkflowInstanceContextRawLive;
    @open
    entity WorkflowInstanceExecutionLogRawLive as projection on db.WorkflowInstanceExecutionLogRawLive;

    entity WorkflowInstanceAttributesRawLive as projection on db.WorkflowInstanceAttributesRawLive;

    // *** RAW DATA DB API Read exposure *** 
    entity WorkflowInstanceRawDB as projection on db.WorkflowInstanceRawDB;
    entity WorkflowExecutionLogRawDB as projection on db.WorkflowInstanceExecutionLogRawDB;
    entity WorkflowAttributesRawDB as projection on db.WorkflowAttributesRawDB;
    entity WorkflowContextRawDB as projection on db.WorkflowContextRawDB;
    entity TaskInstanceRawDB as projection on db.TaskInstanceRawDB;


    // TODO: *** NORMALIZED DATA exposure ***


    // *** Transfer data Live API to DB *** 
    @open
    type object {};

    action testOpenType(input: object) returns object;

    action transferWorkflowInstanceLiveToDB() returns object; // returns Integer
    action transferWorkflowContextLiveToDB() returns object; // returns Integer
    action transferWorkflowAttributesLiveToDB() returns object; // returns Integer
    action transferWorkflowExecutionLogsLiveToDB() returns object; // returns Integer


//    function getWorkflowInstances() returns many db.Workflow_types.WorkflowInstance;

    //entity BPAInstances as projection on external.v1_task_instances;
//    function test as external.v1_task_instances();
//    function external.v1_task_instances() returns many external.Workflow_types.TaskInstance;

}




