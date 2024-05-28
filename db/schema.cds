using { managed, sap } from '@sap/cds/common';
namespace bpamonitor.db;

// ****** Entities for Raw log data in HANA DB *********

/* entity WorkflowInstanceRawDB {
    key id              : String;
    definitionId        : String;
    definitionVersion   : String;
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
    attributes          : Association to many WorkflowAttributesRawDB on attributes.workflow = $self;     
    WFcontext           : Association to WorkflowContextRawDB on WFcontext.workflow = $self; 
    executionLog        : Association to many WorkflowExecutionLogsRawDB on executionLog.workflow = $self;   
}  */

entity WorkflowInstanceRawDB {
  key id          : String;
  OrgRawResponse  : String;
}

entity WorkflowAttributesRawDB {
  key workflow    : Association to WorkflowInstanceRawDB;
  OrgRawResponse  : String;
}

// TODO: As context is very custom from flow to flow, consider:
//    - for RAW: need to store generic, maybe serialized or similar?
//    - for normalized: flow specific, from top level WF id's we know how to build 
//      a hierarchy so we only include custom flow specific artifacts that we know how is structured...
//      !!! Challenge is that this fixates the flow: What if new variables are added in the flow???
//        but maybe we can make it as generic as possible in the normalized version also?

@open
entity WorkflowContextRawDB {
  key workflow    : Association to WorkflowInstanceRawDB;
  OrgRawResponse  : String;
}

@open
entity WorkflowExecutionLogsRawDB {
  key workflow    : Association to WorkflowInstanceRawDB;
  OrgRawResponse  : String;
}


// *******************  NORMALIZED ENTITIES  *********************

entity WorkflowInstanceNormDB {
    key id              : String;
    definitionId        : String;
    definitionVersion   : String;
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
    attributes          : Association to many WorkflowAttributesNormDB on attributes.workflow = $self;     
    WFcontext           : Association to WorkflowContextNormDB on WFcontext.workflow = $self; 
    executionLog        : Association to many WorkflowExecutionLogsNormDB on executionLog.workflow = $self;   
}

entity WorkflowAttributesNormDB {
    key workflow  : Association to WorkflowInstanceNormDB;
    key id      : String;
    label       : String;
    type        : String;
    value       : String;
}

entity WorkflowContextNormDB { // TODO: challenge to normalize without adding custom fields directly, maybe som Key-value pair
  //key id        : String;
  key workflow    : Association to WorkflowInstanceNormDB;
//  startEvent : String;
//  custom: String;
  OrgRawResponse  : String;
}

@open
entity WorkflowExecutionLogsNormDB {
  key workflow        : Association to WorkflowInstanceNormDB;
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

entity TaskInstanceRawDB {
    key id              : String;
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
    workflowInstanceId  : String;
    workflowDefinitionId: String; 
    workflow : Association to WorkflowInstanceRawDB; // on workflow.id = workflowInstanceId;
    recipientUsers : array of String;
    recipientGroups : array of String;
}


/*
entity TaskContextRawDB {

}
*/


/** Hierarchically organized Code List for Genres */
/* entity Genres : sap.common.CodeList {
  key ID   : Integer;
  parent   : Association to Genres;
  children : Composition of many Genres on children.parent = $self;
} */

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

