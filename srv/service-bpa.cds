// *****************************************************************
// Main external service description - service-bpa.cds
// Covers naming of external accessible entity and transfer actions
// *****************************************************************

using { bpamon.db as db } from '../db/schema';


//service customBpaMonitor @(path: '/odata/bpa/customBpaMonitor', requires: 'authenticated-user')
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


    // *** NORMALIZED DATA exposure ***
    entity WorkflowHeaderNormDB as projection on db.WFHeaderNormDB;
    entity WorkflowExecutionLogNormDB as projection on db.WFExecutionLogsNormDB;
    entity WorkflowAttributesNormDB as projection on db.WFAttributesNormDB;
    entity WorkflowContextNormDB as projection on db.WFContextNormDB;
    entity WorkflowGenContextNormDB as projection on db.WFGenContextNormDB;
    entity TaskHeaderNormDB @(cds.redirection.target:true) as projection on db.TSHeaderNormDB;
    entity TaskContextNormDB as projection on db.TSContextNormDB;
    entity TaskGenContextNormDB as projection on db.TSGenContextNormDB;

    entity TaskHeaderVirtualNorm as projection on db.TSHeaderVirtualNorm;
//    entity TaskHeaderVirtualNorm2 as projection on db.TSHeaderVirtualNorm2 order by documentNr asc, taskCreatedAt asc;
    entity ViewContextType1 as projection on db.ViewContextType1;
    entity ViewContextType2 as projection on db.ViewContextType2;
    entity ViewContextType3 as projection on db.ViewContextType3;
//    entity testApplicant as projection on db.testApplicant;

    entity CustomUserInfo as projection on db.CustomUserInfo;

    // ****************************************************************
    // LOAD LOGGING, used by delta load 
    entity LoadLogging as projection on db.LoadLogging;
    entity LoadLogDetails as projection on db.LoadLogDetails;


    @open
    type object {
        testOutput: String
    }; // test
    action testOpenType(input: object) returns object;

    // *** TRANSFER Live API to RAW DB *** 
    action transferWorkflowInstanceLiveToRawDB() returns object; // returns Integer
    action transferWorkflowInstanceContextLiveToRawDB(subWorkflowId: String) returns object; // returns Integer
    action transferWorkflowInstanceAttributesLiveToRawDB() returns object; // returns Integer
    action transferWorkflowInstanceExecutionLogsLiveToRawDB() returns object; // returns Integer
 
    action transferTaskInstanceLiveToRawDB() returns object; // returns Integer
    action transferTaskInstanceContextLiveToRawDB() returns object; // returns Integer
    action transferTaskInstanceAttributesLiveToRawDB() returns object; // returns Integer

    // *** SINGLE TRANSFER Live API to NORMALIZED DB *** 
    action transferWorkflowHeaderLiveToNormDB( mainWorkflowId: String ) returns object; // returns Integer
    action transferWorkflowAttributesLiveToNormDB( mainWorkflowId: String ) returns object; // returns Integer
    action transferWorkflowExecutionLogsLiveToNormDB( mainWorkflowId: String ) returns object; // returns Integer
        
    // TODO: to be implemented 
    action transferTaskHeaderLiveToNormDB( taskInstanceId: String ) returns object; // returns Integer


    // *****************************************************************************************
    // *****************************************************************************************
    // *** EXTERNAL API's - RAW DATA and NORMALIZATION - MAIN LOAD Actions *** 

    // INITIAL LOAD: Transfer WF logs one by one through child objects
    action initLoadBPALogDataForDateRange(   // MAIN method to be used externally, same as transferMainWorkflowsForDateRange()
        startDate: String, endDate: String, numberOfWorkflowLevels: Int16, maxRetryValue: Int16, showUpdatesInLog: Boolean
    ) returns String; 

    // Transfer HANA DB Raw data -> NORM. API
    action initLoadRawLogsFromHanaDbToNormForDateRange(   // MAIN method to be used externally
        startDate: String, endDate: String, numberOfWorkflowLevels: Int16, maxRetryValue: Int16
    ) returns String; 

    // DELTA LOAD: WF logs one by one through child objects, only traversing from "open" Root workflows in HANA DB (status: RUNNING, SUSPENDED, ERRONEOUS)
    action deltaLoadBPALogData(             // MAIN method to be used externally
        numberOfWorkflowLevels: Int16, maxRetryValue: Int16
    ) returns String;

    // DELTA LOAD: Single workflow log transfer (complete WF hierarchy), based on arbitrary input sub workflow 
    action deltaLoadSingleWorkflow(
        subWorkflowId: String, numberOfWorkflowLevels: Int16, maxRetryValue: Int16, showUpdatesInLog: Boolean
    ) returns String;

    // DELTA LOAD: CANCELED processing
    action deltaLoadStoppedAndResumedWFs(
        maxRetryValue: Int16
    ) returns String;

    // *****************************************************************************************
    // *****************************************************************************************
    // *** FOR UNIT TEST
    action testErrorLogInitialLoad(startDate: String, endDate: String) returns String; // for testing Error log entry creation by forcing errors to happen
    action testErrorLogDeltaLoad(subWorkflowId: String, numberOfWorkflowLevels: Int16, maxRetryValue: Int16, showUpdatesInLog: Boolean) returns String; // for testing Error log entry creation by forcing errors to happen

    action testMaxRetryCallApi(startDate: String, endDate: String) returns String; // for testing max retry of BPA API calling

    action transferWorkflowInstanceBpaToHanaDB(bpaWorkflowId: String, rootWorkflowId: String) returns String;
    action calcChecksumSingleWorkflowObject(bpaWorkflowId: String, hanaDbWorkflowId: String) returns String;

    // TEST CASE - Single main workflow transfer Hierarchy test
    action initLoadBPALogDataSingleMainWorkflowTest(
        mainWorkflowId: String, numberOfWorkflowLevels: Int16, maxRetryValue: Int16
    ) returns String; 

    // *****************************************************************************************
    // *** FOR TESTING HANA DB RAW TO HANA DB NORM mapping

    action transferSingleWfHanaDbRawToNorm(hanaDbWorkflowId: String) returns String; 


    // *****************************************************************************************

    action deltaLoadBPALogDataForDateRange(   // MAIN method to be used externally, same as transferAllOpenMainWfInDBDateRange()
        startDate: String, endDate: String 
    ) returns String;

    action transferMainWorkflowsForDateRange(          
        startDate: String, endDate: String, excludeCompletedCancelled: Boolean, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
        ) returns object;
    action transferWorkflowInstanceAllArtifacts(mainWorkflowId : String, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean) returns object;
    action recursiveFindAndTransferWFChildren() returns object;
    action transferTasksForWorklowInstance() returns object;

    action transferAllOpenMainWfInDBDateRange(
        startDate: String, endDate: String, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
        ) returns object; // all WF's except COMPLETED and CANCELED


    // ****************************************************************
    // *** Misc. actions 
    
    action getDbPoolInfo() returns String;

    function userInfo() returns String; // using req.user approach (user attribute - of class cds.User - from the request object)
    function userInfoUAA() returns String; // using the XSUAA API

//    action testExecutionLogChecksum() returns object;

    // Date range test
    action initLoadBPALogDataForDateRangeWithTest(
        startDate: String, endDate: String  //, detailedLog: Boolean
    ) returns object;

    // ****************************************************************
    // *** MISC EXPERIMENTAL TESTS 


//    entity WorkflowHeaderNormDB @(restrict: [
//        { grant:['READ'], to: ['HanaBooksManager'] }
//    ]) as projection on db.WFHeaderNormDB;

//    action testAsync() returns object;
/*    action testAsyncSelectNoPromise(
        startDate: String, endDate: String, transferToDB: Boolean, restrictWorkflowLevel : Boolean, numberOfWorkflowLevels : Integer, detailedLog : Boolean
    ) returns object; */
//    action testAsyncSelectWithPromise() returns object;


//    function getWorkflowInstances() returns many db.Workflow_types.WorkflowInstance;

    //entity BPAInstances as projection on external.v1_task_instances;
//    function test as external.v1_task_instances();
//    function external.v1_task_instances() returns many external.Workflow_types.TaskInstance;


    // METHOD 2: SKIPPED !!!! - WF BULK TRANSFER
/*    action massTransferWorkflowsForDateRange( 
        startDate: String, endDate: String, onlyRoot: Boolean, excludeCompletedCancelled: Boolean, transferToDB: Boolean, restrictWorkflowLevel : String, numberOfWorkflowLevels : Integer, detailedLog : String)
        returns object; */

}




