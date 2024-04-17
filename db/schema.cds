namespace bpamonitor.db;

@cds.persistence.skip
entity WorkflowInstance {
        id                  : String;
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


