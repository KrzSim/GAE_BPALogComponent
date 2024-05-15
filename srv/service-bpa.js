const cds = require("@sap/cds");

const dotenv = require('dotenv');
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;


const getWorkflowInstancesRawLive = async (req) => {
    console.log("    entered getWorkflowInstancesRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
////        path: `/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING`,
//        path: `/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/context`,
path: `/v1/workflow-instances`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
//    console.log("getWorkflowInstancesRawLive - response: ", response)
    return response
}

const getWorkflowInstanceContextRawLive = async (req) => {
    console.log("    entered getWorkflowInstanceContextRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
////        path: `/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING`,
        path: `/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/context`,
//        path: `/v1/workflow-instances/7305c844-d576-11ee-9252-eeee0a9df4e4/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("getWorkflowInstanceContextRawLive - response: ", response)
    return response
}

const getWorkflowInstanceExecutionLogRawLive = async (req) => {
    console.log("    entered getWorkflowInstanceExecutionLogRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
////        path: `/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING`,
        path: `/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/execution-logs`,
//        path: `/v1/workflow-instances/7305c844-d576-11ee-9252-eeee0a9df4e4/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("getWorkflowInstanceExecutionLogRawLive - response: ", response)
    return response
}

const getTaskInstancesRawLive = async (req) => {
    console.log("    entered getTaskInstancesRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
//        path: `/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0`,
        path: `/v1/task-instances`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

//    console.log("getTaskInstancesRawLive - response: ", response)
    return response
}

const getTaskInstanceContextRawLive = async (req) => {
    console.log("    entered getTaskInstanceContextRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
        path: `/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    console.log("getTaskInstanceContextRawLive - response: ", response)
    return response
}

const getTaskInstanceAttributesRawLive = async (req) => {
    console.log("    entered getTaskInstanceAttributesRawLive");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
        path: `/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/attributes`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    console.log("getTaskInstanceAttributesRawLive - response: ", response)
    return response
}

//***************************************************

module.exports = cds.service.impl(async function() {
    console.log("BPA API uri: ",uri);
//    const { WorkflowInstance } = this.entities.WorkflowInstance;
//    const { TaskInstance } = this.entities.TaskInstance;
//    const bpa_api = await cds.connect.to('API_BPA_WORKFLOW');

//    this.on("READ", WorkflowInstance, getWorkflowInstances);
//    this.on("READ", TaskInstance, getTaskInstances);

    this.on('READ', 'WorkflowInstanceRawLive', async req => {
//        return await getWorkflowInstancesRawLive(req)
        return await getWorkflowInstancesRawLive(req)
    });

    this.on('READ', 'WorkflowInstanceContextRawLive', async req => {
        return await getWorkflowInstanceContextRawLive(req)
    });

    this.on('READ', 'WorkflowInstanceExecutionLogRawLive', async req => {
        return await getWorkflowInstanceExecutionLogRawLive(req)
    });

// ***********

    this.on('READ', 'TaskInstanceRawLive', async req => {
        return await getTaskInstancesRawLive(req)
      });

    this.on('READ', 'TaskInstanceContextRawLive', async req => {
        return await getTaskInstanceContextRawLive(req)
    });


    // NOTE !!!: Task attributes seem to be empty both in TSE BPA and NN BPA
    this.on('READ', 'TaskInstanceAttributesRawLive', async req => {
        return await getTaskInstanceAttributesRawLive(req)
    });
})

//**********************************************

/*
async function _getWorkflowInstances(req) {
    console.log("    entered __getWorkflowInstances");

    return bpa_api.tx(req).get("/workflow-instances");
} */

