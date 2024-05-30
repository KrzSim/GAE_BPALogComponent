using { bpamonitor.db as db } from '../db/schema';
//using { Workflow as external } from './external/SPA_Workflow_Runtime_API_spec';


service customBpaMonitor @(path: '/odata/bpa/customBpaMonitor')
{

    // *** RAW DATA Live API Read exposure *** 
    entity WorkflowInstanceRawLive as projection on db.WorkflowInstanceRawLive;

    // NOTE !!!: Not all data are returned for Live API WF context on service call (due to not all custom fields inserted in entity definition), but internally they are fetched
    @open
    entity WorkflowInstanceContextRawLive as projection on db.WorkflowInstanceContextRawLive;
    @open
    entity WorkflowInstanceExecutionLogRawLive as projection on db.WorkflowInstanceExecutionLogRawLive;
    entity WorkflowInstanceAttributesRawLive as projection on db.WorkflowInstanceAttributesRawLive;

    entity TaskInstancesRawLive as projection on db.TaskInstanceRawLive;
    entity TaskSingleInstanceRawLive as projection on db.TaskInstanceRawLive;
    entity TaskInstanceAttributesRawLive as projection on db.TaskInstanceAttributesRawLive;
    entity TaskInstanceContextRawLive as projection on db.TaskInstanceContextRawLive;


    // *** RAW DATA DB API Read exposure *** 
    entity WorkflowInstanceRawDB as projection on db.WorkflowInstanceRawDB;
    entity WorkflowExecutionLogRawDB as projection on db.WorkflowExecutionLogsRawDB;
    entity WorkflowAttributesRawDB as projection on db.WorkflowAttributesRawDB;
    entity WorkflowContextRawDB as projection on db.WorkflowContextRawDB;
    entity TaskInstanceRawDB as projection on db.TaskInstanceRawDB;
    entity TaskAttributesRawDB as projection on db.TaskAttributesRawDB;
    entity TaskContextRawDB as projection on db.TaskContextRawDB;


    // TODO: *** NORMALIZED DATA exposure ***
    entity WorkflowInstanceNormDB as projection on db.WorkflowInstanceNormDB;
    entity WorkflowExecutionLogNormDB as projection on db.WorkflowExecutionLogsNormDB;
    entity WorkflowAttributesNormDB as projection on db.WorkflowAttributesNormDB;
    entity WorkflowContextNormDB as projection on db.WorkflowContextNormDB;

    @open
    type object {}; // test
    action testOpenType(input: object) returns object;

    // *** TRANSFER Live API to RAW DB *** 
    action transferWorkflowInstanceLiveToRawDB() returns object; // returns Integer
    action transferWorkflowInstanceContextLiveToRawDB() returns object; // returns Integer
    action transferWorkflowInstanceAttributesLiveToRawDB() returns object; // returns Integer
    action transferWorkflowInstanceExecutionLogsLiveToRawDB() returns object; // returns Integer
 
    action transferTaskInstanceLiveToRawDB() returns object; // returns Integer
    action transferTaskInstanceContextLiveToRawDB() returns object; // returns Integer
    action transferTaskInstanceAttributesLiveToRawDB() returns object; // returns Integer

    // *** TRANSFER Live API to NORMALIZED DB *** 
    action transferWorkflowInstanceAttributesLiveToNormDB() returns object; // returns Integer
    action transferWorkflowInstanceExecutionLogsLiveToNormDB() returns object; // returns Integer
        

    // *** MAIN LOAD ACTIONS *** 
    action transferWorkflowInstanceAllArtifacts(mainWorkflowId : String) returns object;
    action recursiveFindAndTransferWFChildren() returns object;
    action transferTasksForWorklowInstance() returns object;

//    function getWorkflowInstances() returns many db.Workflow_types.WorkflowInstance;

    //entity BPAInstances as projection on external.v1_task_instances;
//    function test as external.v1_task_instances();
//    function external.v1_task_instances() returns many external.Workflow_types.TaskInstance;

}




