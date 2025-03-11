using { managed, sap } from '@sap/cds/common';
namespace bpamon.db;

// *******  HANA DB LOGGING TABLE FOR LOADS *******
// Logging table for load history, to be used by delta load
entity LoadLogging {
  key ID                : UUID;
  key createdInDbAt     : Timestamp;  // log entry creation time
  loadtype              : String(1);     // (I)NITIAL vs (D)ELTA
  loadtypeDesc          : String(24);
  loadStatus            : String(32);
  intervalStartDateTime : Timestamp; 
  intervalEndDateTime   : Timestamp; 
  loadCompletedEntry    : Boolean;
  nrErrors              : Integer; 
  maxRetries            : Int16;    // SMALLINT
  executionTime         : Integer;
  logComment            : String;
  wfLevelsIncluded      : Int16;   // SMALLINT
}

entity LoadLogDetails {
  key ID                : UUID; // necessary as counter field is not 100% safe
  loadLoggingId         : UUID; // reference key from LoadLogging table
  createdInDbAt         : Timestamp;  // log entry creation time
  counter               : Integer;  // log entry creation time
  loadType              : String(1);     // (I)NITIAL vs (D)ELTA
  logLevel              : String(16); // INFO, ERROR
  logComment            : String;
  rootWorkflowId        : String(36);
  currentWorkflowId     : String(36);
}


// ****** Entities for Raw log data in HANA DB *********

entity WFHeaderRawDB {
  key id            : String(36);
  definitionId      : String(255);
  status            : String(24);
  parentWorkflowId  : String(36);
  rootWorkflowId    : String(36);  
  startedAt         : Timestamp;
  createdInDbAt     : Timestamp;
  updatedInDbAt     : Timestamp;
// should we consider adding rootWorkflowId here? to make selection easier/faster?  
  orgRawResponse    : String(5000);  // creates a NVARCHAR(5000), which is Unicode with max length 5000. TODO: Need to check if this is sufficient
}

entity WFAttributesRawDB {
  @assert.integrity: false 
  key workflow    : Association to WFHeaderRawDB; 
  key counter     : Integer;  // TODO
  orgRawResponse  : String(5000);
}

// TODO: As context is very custom from flow to flow, consider:
//    - for RAW: need to store generic, maybe serialized or similar?
//    - for normalized: flow specific, from top level WF id's we know how to build 
//      a hierarchy so we only include custom flow specific artifacts that we know how is structured...
//      !!! Challenge is that this fixates the flow: What if new variables are added in the flow???
//        but maybe we can make it as generic as possible in the normalized version also?

entity WFContextRawDB {
  @assert.integrity: false 
  key workflow    : Association to WFHeaderRawDB;
  key counter     : Integer;   
  orgRawResponse  : String(5000); // TODO: CHANGE BACK TO 5000 !!!
}

//
entity WFExecutionLogsRawDB {
  @assert.integrity: false 
  key workflow    : Association to WFHeaderRawDB;
  key id          : String(36);
//  key counter     : Integer;  // TEST SPLIT
  orgRawResponse  : String(5000);
}

entity TSHeaderRawDB {
  key id          :String(36);
  workflowId      : String(36);
  orgRawResponse  : String(5000);
}

entity TSAttributesRawDB {
  key id          : String(36);
  orgRawResponse  : String(5000);
}

entity TSContextRawDB {
  key id          : String(36);
  orgRawResponse  : String(5000);
}


// *******************  NORMALIZED ENTITIES  *********************

entity WFHeaderNormDB {
    key id              : String(36);
    definitionId        : String;
    definitionVersion   : String;
    subject             : String;
    status              : String; // "RUNNING",
    businessKey         : String;
    parentInstanceId    : String(36);
    rootInstanceId      : String(36);
    applicationScope    : String;
    projectId           : String; // "eu10.tse-dev-eu10.davidformlinks",
    projectVersion      : String; // "1.0.1",
    startedBy           : String; 
    completedAt         : String; // null or timestamp "2024-04-15T08:29:29.386Z" 
    startedAt           : String; // "2024-04-15T08:29:29.386Z"
    createdInDbAt       : Timestamp;
    updatedInDbAt       : Timestamp;
    environmentId       : String;
//    attributes          : Association to WFAttributesNormDB on attributes.workflow = $self;     
//    WFcontext           : Association to WFContextNormDB on WFcontext.workflow = $self; 
//    WFGenContext        : Association to WFGenContextNormDB on WFGenContext.workflow = $self; 
//    executionLog        : Association to many WFExecutionLogsNormDB on executionLog.workflow = $self;   
}

entity WFAttributesNormDB {
    @assert.integrity: false
    key workflow  : Association to WFHeaderNormDB;
    //key id        : String(36);
    type          : String;
    areaCode      : String;
    createdBy     : String;
    businessKey   : String;
    companyCode   : String;
    createdInDbAt : Timestamp;
    updatedInDbAt : Timestamp;    
} 

entity WFContextNormDB { // TODO: challenge to normalize without adding custom fields directly, maybe som Key-value pair
  @assert.integrity: false
  key workflow            : Association to WFHeaderNormDB;
// startEvent data:
  se_processDetails_BusinessKey  : String;

  se_rulesType1              : String;
  se_rulesType1_ApproverType : String;
  se_rulesType1_Approver     : String;

  se_rulesType2      : String;
  se_rulesType2_ApproverGroup1     : String;
  se_rulesType2_ApproverGroup1Mail : String;
  se_rulesType2_ApproverGroup2     : String;
  se_rulesType2_ApproverGroup2Mail : String;
  se_rulesType2_ApproverGroup3     : String;
  se_rulesType2_ApproverGroup3Mail : String;
  se_rulesType2_ApproverGroup4     : String;
  se_rulesType2_ApproverGroup4Mail : String;
  se_rulesType2_ApproverGroup5     : String;
  se_rulesType2_ApproverGroup5Mail : String;

  se_rulesType3                    : String;
  se_rulesType3_IceApproval        : Boolean;

  se_documentDetails_Type              : String;
  se_documentDetails_CreatedBy         : String;
  se_documentDetails_DocumentId        : String;
  se_documentDetails_AreaCode          : String;
  se_documentDetails_AreaDescr         : String;
  se_documentDetails_CreatedByUserType : String;
  se_documentDetails_Date              : String;

  createdInDbAt : Timestamp;
  updatedInDbAt : Timestamp;    
//  startEvent : String;
//  custom: String;
}

@open
entity WFExecutionLogsNormDB {
  @assert.integrity: false
  key workflow        : Association to WFHeaderNormDB;
  key id              : String(36); // Each execution log has its own id, different from WF Header id
  type                : String;
  timestamp           : String;
  referenceInstanceId : String;
  parentInstanceId    : String;
  rootInstanceId      : String;
  activityId          : String;
  userId              : String;
  subject             : String;
  subflow             : String(1000);
  subflowWorkflowInstanceId   : String;
  subflowWorkflowDefinitionId : String;
  subflowBusinessKey          : String;
  runId                       : String;
  retriesRemaining            : Int16;
  errorMessage                : String(1000);
  errorCode                   : String;
  errorLogId                  : String;
  actionTaskActionIdentifier  : String;  
  actionTaskDestination       : String;  
  ruleServiceId               : String;
  ruleServiceVersion          : String;
  recipientUsers      : array of String;  
  recipientGroups     : array of String;  
  initiatorId         : String;
  taskId              : String;
  changes_update      : array of String;
  destinationSubdomain: String;
}

entity TSHeaderNormDB {
  key id              : String(36);
  activityId          : String;
  definitionId        : String;
  definitionVersion   : String;
  description         : String; 
  subject             : String;
  status              : String; // "RUNNING",
  processor           : String;
  priority            : String;
  applicationScope    : String;
  createdBy           : String; 
  createdAt           : String; // "2024-04-15T08:29:29.386Z"
  claimedAt           : String;
  lastChangedAt       : String;
  completedAt         : String; // null or timestamp "2024-04-15T08:29:29.386Z" 
  dueDate             : Timestamp;
  rootWorkflowInstanceId : String;
  workflowInstanceId  : String;
  workflowDefinitionId: String; 
@assert.integrity: false
  workflow            : Association to WFHeaderNormDB; // on workflow.id = workflowInstanceId;
//  TScontext           : Association to TSContextNormDB on TScontext.task = $self; 
  recipientUsersString  : String;
  recipientGroupsString : String;
  recipientUsers      : array of String;
  recipientGroups     : array of String;
  taskComment         : String(2048);
  taskResult          : UInt8;  // 1 = Approved, 2 = Rejected, 3...? reserved for f.ex. forwarding etc.
}

// *********************************


@cds.persistence.skip
entity ViewContextType3 as 
SELECT from WFContextRawDB 
{
  key workflow,
  WFContextRawDB.counter as counter : String,
  workflow.rootWorkflowId as rootWorkflowId : String,
  workflow.definitionId as definitionId : String,
  WFContextRawDB.orgRawResponse as contextJson: String
}
where workflow.definitionId = 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3';


@cds.persistence.skip
entity ViewContextType2 as 
SELECT from WFContextRawDB 
{
  key workflow,
  WFContextRawDB.counter as counter : String,
  workflow.rootWorkflowId as rootWorkflowId : String,
  workflow.definitionId as definitionId : String,
  WFContextRawDB.orgRawResponse as contextJson: String
}
where workflow.definitionId = 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType2';


@cds.persistence.skip
entity ViewContextType1 as 
SELECT from WFContextRawDB 
{
  key workflow,
  WFContextRawDB.counter as counter : String,
  workflow.rootWorkflowId as rootWorkflowId : String,
  workflow.definitionId as definitionId : String,
  WFContextRawDB.orgRawResponse as contextJson: String
}
where workflow.definitionId = 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType1';

/* 
@cds.persistence.skip
entity HelperWFContext as SELECT from WFContextRawDB
{
  key WFContextRawDB.workflow as workflowIdKey: String,
  WFContextRawDB.orgRawResponse as orgRawResponse: String    
}
where definitionId = 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3';
*/

@cds.persistence.skip
entity TSHeaderVirtualNorm {
  @assert.integrity: false
  key task  : Association to TSHeaderNormDB;  
//  workflow  : Association to WFHeaderNormDB;
  workflowStartedBy : String;
  workflowSubject : String;
  taskResultText : String;
}

/*entity testApplicant as 
SELECT from TSHeaderNormDB 
  INNER JOIN WFHeaderNormDB on TSHeaderNormDB.workflowInstanceId = WFHeaderNormDB.id
  INNER JOIN WFGenContextNormDB on TSHeaderNormDB.workflowInstanceId = WFGenContextNormDB.workflowId
  {
    key TSHeaderNormDB.id,
        TSHeaderNormDB.subject as taskSubject: String,
        TSHeaderNormDB.status as taskStatus: String,    
        TSHeaderNormDB.dueDate as taskDueDate: String,
        TSHeaderNormDB.createdBy as taskCreatedBy: String,
        TSHeaderNormDB.createdAt as taskCreatedAt: String,
        TSHeaderNormDB.processor as taskProcessor: String,
        TSHeaderNormDB.workflowInstanceId as workflowInstanceId: String,
        WFGenContextNormDB.name as gencontextName: String,
        WFGenContextNormDB.value as gencontextValue: String
  } */
  

/* entity WFGenContextNormDBHelper as 
SELECT from WFGenContextNormDB
{
  *,
  WFGenContextNormDB.workflow as workflowId: ; 
} */

/*
  key workflow    : Association to WFHeaderNormDB;
  key ID          : UUID;
  parent          : UUID;
  hierarchyLevel  : Int16;
  entryType       : String(10);   // "NODE" or "FIELD" 
  name            : String;
  value           : String(512); 
*/

//  INNER JOIN WFGenContextNormDB on TSHeaderNormDB.workflowInstanceId = WFGenContextNormDB.workflow


/*  
key workflow    : Association to WFHeaderNormDB;
  key ID          : UUID;
  parent          : UUID;
  hierarchyLevel  : Int16;
  entryType       : String(10);   // "NODE" or "FIELD" 
  name            : String;
  value           : String(512);   */


/* @cds.persistence.skip
entity TSHeaderVirtualNorm2 as 
  SELECT from TSHeaderNormDB 
  INNER JOIN WFHeaderNormDB on TSHeaderNormDB.workflowInstanceId = WFHeaderNormDB.id
  {
    key TSHeaderNormDB.id,
        TSHeaderNormDB.subject as taskSubject: String,
        TSHeaderNormDB.status as taskStatus: String,
        TSHeaderNormDB.dueDate as taskDueDate: String,
        TSHeaderNormDB.createdBy as taskCreatedBy: String,
        TSHeaderNormDB.createdAt as taskCreatedAt: String,
        TSHeaderNormDB.processor as taskProcessor: String,
//        TSHeaderNormDB.rootWorkflowInstanceId as rootWorkflowInstanceId: String,
        TSHeaderNormDB.workflowInstanceId as workflowInstanceId: String,

        TSHeaderNormDB.recipientUsersString as taskRecipientUsersString: String,
        TSHeaderNormDB.recipientGroupsString as taskRecipientGroupsString: String,
        TSHeaderNormDB.recipientUsers,
        TSHeaderNormDB.recipientGroups,
        UPPER(substring(ltrim(TSHeaderNormDB.recipientUsersString,' '),1,4)) as user: String, 

        TSHeaderNormDB.taskResult as taskResult: String,

        substring(WFHeaderNormDB.subject,18,50) as workflowSubject: String,
//        WFHeaderNormDB.subject as workflowSubject: String,
        WFHeaderNormDB.startedBy as workflowStartedBy: String,
        WFHeaderNormDB.businessKey as businessKey: String,
        case
          when substring(WFHeaderNormDB.businessKey,1,2) = 'FI' then substring(WFHeaderNormDB.businessKey,4,30)
          when substring(WFHeaderNormDB.businessKey,1,2) = 'SD' then substring(WFHeaderNormDB.businessKey,4,30)
          when substring(WFHeaderNormDB.businessKey,1,2) = 'MM' then substring(WFHeaderNormDB.businessKey,6,30)
        end as documentNr: String,

//        case 
//          when TSHeaderNormDB.status = 'READY' then 'Ready'
//          when TSHeaderNormDB.status = 'CANCELED' then 'Cancelled'
//          when TSHeaderNormDB.status = 'COMPLETED' then 'Completed'
//        end as taskResultText: String,  
        case 
          when TSHeaderNormDB.taskResult = '1' then 'Approved'
          when TSHeaderNormDB.taskResult = '2' then 'Rejected'
          when TSHeaderNormDB.status = 'CANCELED' then 'Canceled'
          else 'Pending'       
        end as taskResultText: String,

        case 
          when substring(WFHeaderNormDB.businessKey,1,2) = 'FI' then 'FI'
          when substring(WFHeaderNormDB.businessKey,1,2) = 'SD' then 'SD'
          when substring(WFHeaderNormDB.businessKey,1,2) = 'MM' then 'MM'
        end as businessArea: String

//        workflow : Association to WFHeaderNormDB

//  workflowStartedBy : String;
//  workflowSubject : String;
//  taskResultText : String;

  };
*/



entity TSContextNormDB {
  @assert.integrity: false
  key task  : Association to TSHeaderNormDB;  

  prevApprComment_approver  : String;
  prevApprComment_comment   : String;
  prevApprComment_date      : String;

  document_area             : String;
  document_createdBy        : String;
  document_date             : String;
  document_ID               : String;
  document_type             : String;

  openDocumentSAPWebGUILink : String(500);
} 


entity TSGenContextNormDB {
  @assert.integrity: false
  key task        : Association to TSHeaderNormDB;
  key ID          : UUID;
  parent          : UUID;
  hierarchyLevel  : Int16;
  entryType       : String(10);   // "NODE" or "FIELD" 
  name            : String;
  value           : String(2048); // changed from 512
}


// ----------------------------------------
// WF generic entities
entity WFGenContextNormDB {
  @assert.integrity: false
  key workflow    : Association to WFHeaderNormDB;
  key ID          : UUID;
  parent          : UUID;
  hierarchyLevel  : Int16;
  entryType       : String(10);   // "NODE" or "FIELD" 
  name            : String;
  value           : String(2048); // changed from 512
  workflowId      : String(36);
} 

@cds.persistence.skip
entity CustomUserInfo {
//  key dummyId : String;
//  user: String;
    id : String; // req.user.id,
    tenant : String; // : req.tenant,
    _roles: String; // req.user._roles,
    attr : String; // req.user.attr
}




// ********************************************************************
// ****** Entities for LIVE reading via API in event handlers *********

@cds.persistence.skip
entity WorkflowInstanceRawLive {
        key id              : String;
        definitionId        : String;
        definitionVersion   : Integer;
        subject             : String;
        status              : String; // "RUNNING",
        businessKey         : String;
        parentInstanceId    : String;
        rootInstanceId      : String;
        applicationScope    : String;
        projectId           : String; // "eu10.tse-dev-eu10.davidformlinks",
        projectVersion      : String; // "1.0.1",
        startedBy           : String; 
        completedAt         : String; // null or timestamp "2024-04-15T08:29:29.386Z" 
        startedAt           : String; // "2024-04-15T08:29:29.386Z"
}

@cds.persistence.skip
entity TaskInstanceRawLive {
        key id              : String;
        activityId          : String;
        definitionId        : String;
        definitionVersion   : Integer;
        description         : String; 
        subject             : String;
        status              : String; // "RUNNING",
        processor           : String;
        priority            : String;
        applicationScope    : String;
        createdBy           : String; 
        createdAt           : String; // "2024-04-15T08:29:29.386Z"
        claimedAt           : String;
        lastChangedAt       : String;
        completedAt         : String; // null or timestamp "2024-04-15T08:29:29.386Z" 
        dueDate             : Timestamp;
        workflowInstanceId  : String;
        workflow : Association to WorkflowInstanceRawLive on workflow.id = workflowInstanceId;
        workflowDefinitionId: String; 
        recipientUsers : array of String;
        recipientGroups : array of String;

}

// TODO: create Task attriutes and context "RawLive" entities
@cds.persistence.skip
entity TaskInstanceAttributesRawLive {
  misc: String;
}

@cds.persistence.skip
entity TaskInstanceContextRawLive {
  misc: String;
} 



// Note - Open Type!!! The Node.js runtime currently only supports the feature for actions via REST. 
// Full support will be available in the new OData adapter in @sap/cds^8
// -> sap/cds 8 skulle komme omkring juni 2024 !!!
@cds.persistence.skip
@open // open type, see https://cap.cloud.sap/docs/advanced/odata#open-types
entity WorkflowInstanceContextRawLive {
  startEvent : String;
  custom: String;
//  decision_setInitialFormVariables_1: String;  // example, custom property from WF in Trifork system 
  misc: String;
}

@cds.persistence.skip
entity WorkflowInstanceAttributesRawLive {
    key id      : String;
    label       : String;
    type        : String;
    value       : String;
}

@cds.persistence.skip
@open // open type, see https://cap.cloud.sap/docs/advanced/odata#open-types
entity WorkflowInstanceExecutionLogRawLive {
  key id              : String;
  type                : String;
  timestamp           : String;
  referenceInstanceId : String;
  parentInstanceId    : String;
  activityId          : String;
  userId              : String;
  subject             : String;
  subflow             : String;
  recipientUsers      : array of String;  
  recipientGroups     : array of String;  
  initiatorId         : String;
  taskId              : String;
}


// ***********************************************************************************************************
// ****** Types from BPA API *******

type Workflow_types.TaskInstance {
  @description : 'The definition ID of the user task instance. The ID is at most 255 characters long.'
  activityId : String(255);
  @description : 'The time when the user task instance was claimed and its status changed to RESERVED.'
  claimedAt : Timestamp;
  @description : 'The time when the user task instance status changed to COMPLETED.'
  completedAt : Timestamp;
  @description : 'The time when the user task instance was created.'
  createdAt : Timestamp;
  @description : 'The user who created the user task instance. The user ID is at most 255 characters long.'
  createdBy : String(255);
  @description : 'The last time the user task instance was changed.'
  lastChangedAt : Timestamp;
  @description : 'The description of the user task instance.'
  description : String;
  @description : 'The ID of the user task instance. The ID is at least 36 characters long.'
  id : String(255);
  @description : 'The priority of the user task instance.'
  @assert.range : true
  priority : String enum {
    VERY_HIGH;
    HIGH;
    MEDIUM;
    LOW;
  };
  @description : 'The time when the user task instance is or was due to be COMPLETED.'
  dueDate : Timestamp;
  @description : 'The user who is processing (has claimed) the user task instance. The user ID is at most 255 characters long.'
  processor : String(255);
  @description : 'The recipient users of the user task instance.'
  recipientUsers : many Workflow.anonymous.type0;
  @description : 'The recipient groups of the user task instance.'
  recipientGroups : many Workflow.anonymous.type1;
  @description : 'The status of the user task instance.'
  @assert.range : true
  status : String enum {
    READY;
    RESERVED;
    CANCELED;
    COMPLETED;
  };
  @description : 'The subject of the user task instance. The subject is at most 255 characters long.'
  subject : String(255);
  @description : 'The definition ID of the workflow the user task instance belongs to. The ID is at most 64 characters long.'
  workflowDefinitionId : String(64);
  @description : 'The instance ID of the workflow the user task instance belongs to. The ID is at least 36 characters long.'
  workflowInstanceId : String(255);
  @description : 'Attributes of the user task instance. Present only if the $expand parameter in the query has the value "attributes".'
  attributes : many Workflow_types.CustomAttribute;
  @description : `The definition ID of the user task.
It consists of the ID of the task defined in the workflow definition (task definition ID) as well as the workflow definition ID delimited by an '@' sign.
`
  definitionId : String(511);
  @description : 'The scope to which the definition belongs. Either "own", "shared" or a named scope.'
  applicationScope : String;
};

@description : 'The ID of the user. The user ID is at most 255 characters long.'
type Workflow.anonymous.type0 : String(255);

@description : 'The ID of the group. The group ID is at most 255 characters long.'
type Workflow.anonymous.type1 : String(255);

type Workflow_types.WorkflowInstance {
  @description : 'The ID of the workflow definition for which the instance was started. The ID is at most 64 characters long.'
  definitionId : String(64);
  @description : 'The version of the workflow definition for which the instance was started.'
  definitionVersion : String;
  @description : 'The workflow instance ID. The ID is at least 36 characters long.'
  id : String(255);
  @description : 'The time when the workflow instance started.'
  startedAt : Timestamp;
  @description : 'The user who started the workflow instance. The user ID is at most 255 characters long.'
  startedBy : String(255);
  @description : 'The time when the workflow instance status changed to COMPLETED.'
  completedAt : Timestamp;
  @description : ```
  The status of the workflow instance. The status values as returned by this API have the following corresponding terms in user interfaces of SAP Build Process Automation:
  * RUNNING - Running
  * ERRONEOUS - Error
  * SUSPENDED - On Hold
  * CANCELED - Canceled
  * COMPLETED - Completed
  ```
  @assert.range : true
  status : String enum {
    RUNNING;
    ERRONEOUS;
    SUSPENDED;
    CANCELED;
    COMPLETED;
  };
  @description : 'The business key of the workflow instance. The business key of a workflow instance is limited to 255 characters.'
  businessKey : String(255);
  @description : 'The subject of the workflow instance. The subject of a workflow instance is limited to 255 characters.'
  subject : String(255);
  @description : 'The workflow root instance ID. The root ID is at least 36 characters long.'
  rootInstanceId : String(255);
  @description : 'The workflow parent instance ID. The parent ID can be null or at least 36 characters long.'
  parentInstanceId : String(255);
  @description : 'The scope to which the workflow instance belongs. Either "own", "shared", or a named scope.'
  applicationScope : String;
  @description : 'The project ID  of the SAP Build Process Automation project to which workflowinstance belongs to. It has the format of region.subaccount.projectName. The projectid is limited to 255 characters.'
  projectId : String(255);
  @description : 'The project version of SAP Build Process Automation project to which workflowinstance belongs to. The projectversion is limited to 64 characters.'
  projectVersion : String(64);
  @description : 'Attributes of the workflow instance. Present only if the $expand parameter in the query has the value "attributes".'
  attributes : many Workflow_types.CustomAttribute;
};

type Workflow_types.CustomAttribute {
  @description : 'The ID of the attribute.'
  id : String(255);
  @description : 'The label which represents how the attribute should be presented to end users.'
  label : String(255);
  @description : 'The value of the attribute.'
  value : String(4000);
  @description : 'The type of the attribute.'
  @assert.range : true
  type : String enum {
    string;
  };
};

