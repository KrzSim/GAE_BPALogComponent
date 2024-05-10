const cds = require("@sap/cds");

const dotenv = require('dotenv');
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;


const getWorkflowInstances = async (req) => {
    console.log("    entered getWorkflowInstances");
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING`,
        path: `/v1/workflow-instances`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
//    console.log("getWorkflowInstances - response: ", response)
    return response
}

const getTaskInstances = async (req) => {
    console.log("    entered getTaskInstances");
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

    console.log("getTaskInstances - response: ", response)
    return response
}

const getTaskInstanceContext = async (req) => {
    console.log("    entered getTaskInstanceContext");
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

    console.log("getTaskInstanceContext - response: ", response)
    return response
}

const getTaskInstanceAttributes = async (req) => {
    console.log("    entered getTaskInstanceAttributes");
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

    console.log("getTaskInstanceAttributes - response: ", response)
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

    this.on('READ', 'WorkflowInstance', async req => {
        return await getWorkflowInstances(req)
    });

    this.on('READ', 'TaskInstance', async req => {
        return await getTaskInstanceContext(req)
      });

    this.on('READ', 'TaskInstanceContext', async req => {
        return await getTaskInstanceContext(req)
    });

    // NOTE: Task attributes seem to be empty both in TSE BPA and NN BPA
    this.on('READ', 'TaskInstanceAttributes', async req => {
        return await getTaskInstanceAttributes(req)
    });
})

//**********************************************

/*
async function _getWorkflowInstances(req) {
    console.log("    entered __getWorkflowInstances");

    return bpa_api.tx(req).get("/workflow-instances");
} */

