using { bpamon.db as db } from '../db/schema';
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
    entity WorkflowInstanceRawDB as projection on db.WFHeaderRawDB;
    entity WorkflowExecutionLogRawDB as projection on db.WFExecutionLogsRawDB;
    entity WorkflowAttributesRawDB as projection on db.WFAttributesRawDB;
    entity WorkflowContextRawDB as projection on db.WFContextRawDB;
    entity TaskInstanceRawDB as projection on db.TSHeaderRawDB;
    entity TaskAttributesRawDB as projection on db.TSAttributesRawDB;
    entity TaskContextRawDB as projection on db.TSContextRawDB;


    // TODO: *** NORMALIZED DATA exposure ***
    entity WorkflowInstanceNormDB as projection on db.WFHeaderNormDB;
    entity WorkflowExecutionLogNormDB as projection on db.WFExecutionLogsNormDB;
    entity WorkflowAttributesNormDB as projection on db.WFAttributesNormDB;
    entity WorkflowContextNormDB as projection on db.WFContextNormDB;

    @open
    type object {
        testOutput: String
    }; // test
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
        

    // ****************************************************************
    // *** MAIN LOAD ACTIONS *** 

    // INITIAL LOAD: Transfer WF logs one by one through child objects
    action initLoadBPALogDataForDateRange(   // MAIN method to be used externally, same as transferMainWorkflowsForDateRange()
        startDate: String, endDate: String, detailedLog : Boolean
    ) returns object;

    action transferMainWorkflowsForDateRange(          
        startDate: String, endDate: String, excludeCompletedCancelled: Boolean, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
        ) returns object;
    action transferWorkflowInstanceAllArtifacts(mainWorkflowId : String, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean) returns object;
    action recursiveFindAndTransferWFChildren() returns object;
    action transferTasksForWorklowInstance() returns object;


    // *** DELTA LOAD: WF logs one by one through child objects, only traversing from "open" Root workflows in HANA DB (RUNNING, SUSPENDED, ERRONEOUS)
    action deltaLoadBPALogDataForDateRange(   // MAIN method to be used externally, same as transferAllOpenMainWfInDBDateRange()
        startDate: String, endDate: String, detailedLog: Boolean
    ) returns object;

    action transferAllOpenMainWfInDBDateRange(
        startDate: String, endDate: String, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
        ) returns object; // all WF's except COMPLETED and CANCELLED


    // ****************************************************************
    // *** TEST CASES - UNIT TEST
    
    // TODO: do we need single objec tests, or is inclusion as part of hierarchy test enough?
    action testTransferToHanaSingleObjects() returns object; // TC 1

/*    type testOutput {
        error: Boolean
        testsTotal: Integer
//        testsFailed : Integer
    }; */



    // Hierarchy test
    action initLoadBPALogDataSingleMainWorkflowTest(
        mainWorkflowId: String, detailedLog: Boolean
    ) returns String; // object;

    // Date range test
    action initLoadBPALogDataForDateRangeWithTest(
        startDate: String, endDate: String, detailedLog: Boolean
    ) returns object;

    // Delta after load
    // TODO:


    // read single data instance for all entites (WF and Task Header, context etc)
    // ...and calc checksum for each entity/object instance read. so we have covered all entity types
    // call initLoadBPALogDataForDateRange (the method which is tested)
    // read same instances from HANA DB
    // ...and calc checksum for each entity/object instance read. so we have covered all entity types
    // compare checksums




    // ****************************************************************
    // *** MISC EXPERIMENTAL TESTS 
    action testAsync() returns object;
    action testAsyncSelectNoPromise(
        startDate: String, endDate: String, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
    ) returns object;
    action testAsyncSelectWithPromise() returns object;


//    function getWorkflowInstances() returns many db.Workflow_types.WorkflowInstance;

    //entity BPAInstances as projection on external.v1_task_instances;
//    function test as external.v1_task_instances();
//    function external.v1_task_instances() returns many external.Workflow_types.TaskInstance;


    // METHOD 2: SKIPPED !!!! - WF BULK TRANSFER
/*    action massTransferWorkflowsForDateRange( 
        startDate: String, endDate: String, onlyRoot: Boolean, excludeCompletedCancelled: Boolean, transferToDB: Boolean, restrictWorkflowLevel : String, numberOfWorkflowLevels : Integer, detailedLog : String)
        returns object; */

}




