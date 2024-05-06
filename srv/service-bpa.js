const cds = require("@sap/cds");

const dotenv = require('dotenv');
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;


module.exports = cds.service.impl(async function() {
    console.log("BPA API uri: ",uri);
    const { WorkflowInstance } = this.entities.WorkflowInstance;
    const { TaskInstance } = this.entities.TaskInstance;
//    const bpa_api = await cds.connect.to('API_BPA_WORKFLOW');

    this.on("READ", WorkflowInstance, getWorkflowInstances);
    this.on("READ", TaskInstance, getTaskInstances);

/*    this.on('getWorkflowInstances', async(req)=>{
      getWorkflowInstances(req);  
      return req.data;
    }) */

})

const getWorkflowInstances = async () => {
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
    console.log("getWorkflowInstances - response: ", response)
    return response
}

const getTaskInstances = async () => {
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    const response = await bpa_api.send({
        method: "GET",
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

/*
async function _getWorkflowInstances(req) {
    console.log("    entered __getWorkflowInstances");

    return bpa_api.tx(req).get("/workflow-instances");
} */

