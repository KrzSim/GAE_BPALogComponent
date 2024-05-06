using { bpamonitor.db as db } from '../db/schema';
//using { Workflow as external } from './external/SPA_Workflow_Runtime_API_spec';


service customBpaMonitor @(path: '/odata/bpa/customBpaMonitor')
{
    entity WorkflowInstance as projection on db.WorkflowInstance;

    entity TaskInstance as projection on db.TaskInstance;

//    function getWorkflowInstances() returns many db.Workflow_types.WorkflowInstance;

    //entity BPAInstances as projection on external.v1_task_instances;
//    function test as external.v1_task_instances();
//    function external.v1_task_instances() returns many external.Workflow_types.TaskInstance;

}




