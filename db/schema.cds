namespace bpamonitor.db;

@cds.persistence.skip
entity WorkflowInstance {
        id                  : String;
        definitionId        : String;
        definitionVersion   : Integer;
        subject             : String;
//        status              : String; // "RUNNING",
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

