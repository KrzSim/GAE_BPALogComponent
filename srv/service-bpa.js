const cds = require("@sap/cds");

const dotenv = require('dotenv');  
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;  // TODO: should we use this instead?


const transferWorkflowInstances = async (req,bpa_api) => {

}

const transferWorkflowInstanceContextLiveToDB = async (req,bpa_api, workflowInstanceId) => {

    let path = "/workflow/rest/v1/workflow-instances/" + workflowInstanceId + "/context"

    // ------ READ from LIVE API ------
    const response = await bpa_api.send({
        method: "GET",
        path: path,      
//        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("transferWorkflowInstanceContexts() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowContextRawDB } = cds.entities('bpamonitor.db') 
    
    // traverse JSON - Move complete context structure into field "misc"
    let wrappedJson = {
        workflow_id: 51,
        startEvent: response.startEvent,
        custom: response.custom,
        misc: response
    }
    console.log("  "); console.log(" WRAPPED JSON: -----------------: ")
    console.log("transferWorkflowInstanceContexts() - wrappedJSON: ", wrappedJson)

    console.log("  ")    
    console.log("  --- BEFORE INSERT/UPSERT --- ")    
    console.log("  ")    
    
    console.log("!!! test UPSERT CONTEXT to Raw DB: ", await UPSERT.into (WorkflowContextRawDB, [wrappedJson]) )
    console.log("  ")  
    console.log("    LEAVING transferWorkflowsRawLiveToDB()");

    return 0
}


const transferWorkflowsRawLiveToDB = async (req,bpa_api) => {

    // ------ READ from LIVE API ------
    const response = await bpa_api.send({
        method: "GET",
        path: `/workflow/rest/v1/workflow-instances/a29af7a1-fbf8-11ee-886f-eeee0a9620a6/`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("transferWorkflowsRawLiveToDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")   
//    console.log("own_endpoint: ", srv)  //    console.log("own_endpoint entities: ", srv.entities.WorkflowInstanceRawDB)

    const { WorkflowInstanceRawDB } = cds.entities('bpamonitor.db') 
    console.log("  ")    
    console.log("  ")    
    console.log("test READ from Raw DB: ", await SELECT.from (WorkflowInstanceRawDB, 2))

    //console.log("test test test", await srv.run (SELECT.from(srv.entities.WorkflowInstanceRawDB)))
//    await srv.run (UPDATE.from(srv.entities.WorkflowInstanceRawDB))

console.log("  ")    
console.log("  ")    

    console.log("!!! test WRITE TO Raw DB: ", await UPSERT.into (WorkflowInstanceRawDB, [response]) )

console.log("  ")  

/*    const resp_read_test = await srv.send({
        method: "GET",
        path: `/WorkflowInstanceRawDB/`,
//        path: `/WorkflowInstanceRawDB/a29af7a1-fbf8-11ee-886f-eeee0a9620a6`,        
        headers: {
            "Content-Type": "application/json"
        }
    })
    console.log("calling READ via own service API: ", resp_read_test) */

/*    const resp_write = await srv.send({
        method: "POST",

        path: `/WorkflowInstanceRawDB/`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        data: {
            "id": "5001",
            "definitionId": "hardcoded from ",
            "definitionVersion": "1.0.1",
            "subject": "this is creating using POST in JS method",
            "status": "RUNNING",
            "businessKey": "ZZ_1234",
            "parentInstanceId": null,
            "rootInstanceId": null,
            "applicationScope": null,
            "projectId": null,
            "projectVersion": null,
            "startedBy": null,
            "completedAt": null,
            "startedAt": null
        }
    })  */

    console.log("    LEAVING transferWorkflowsRawLiveToDB()");

    return 0
} 

//*****************************************************************************************
const getWorkflowInstancesRawLive = async (req,bpa_api) => {
    console.log("    entered getWorkflowInstancesRawLive");
    const response = await bpa_api.send({
        method: "GET",
////        path: `/workflow/rest/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING`,
//        path: `/workflow/rest/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/context`,
path: `/workflow/rest/v1/workflow-instances`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
//    console.log("getWorkflowInstancesRawLive - response: ", response)
    return response
}

const getWorkflowInstanceContextRawLive = async (req,bpa_api) => {
    console.log("    entered getWorkflowInstanceContextRawLive");
    const response = await bpa_api.send({
        method: "GET",
        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
//        path: `/workflow/rest/v1/workflow-instances/cc167b39-1363-11ef-a99e-eeee0a8e69bd/context`,
//        path: `/workflow/rest/v1/workflow-instances/a29af7a1-fbf8-11ee-886f-eeee0a9620a6/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("getWorkflowInstanceContextRawLive - response: ", response)
    return response
}

const getWorkflowInstanceExecutionLogRawLive = async (req,bpa_api) => {
    console.log("    entered getWorkflowInstanceExecutionLogRawLive");
    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/execution-logs`,
        path: `/workflow/rest/v1/workflow-instances/cc167b39-1363-11ef-a99e-eeee0a8e69bd/execution-logs`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("getWorkflowInstanceExecutionLogRawLive - response: ", response)
    return response
}

const getTaskInstancesRawLive = async (req,bpa_api) => {
    console.log("    entered getTaskInstancesRawLive");
    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0`,
        path: `/workflow/rest/v1/task-instances`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    return response
}

const getTaskInstanceContextRawLive = async (req,bpa_api) => {
    console.log("    entered getTaskInstanceContextRawLive");
    const response = await bpa_api.send({
        method: "GET",
        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    return response
}

const getTaskInstanceAttributesRawLive = async (req,bpa_api) => {
    console.log("    entered getTaskInstanceAttributesRawLive");
    const response = await bpa_api.send({
        method: "GET",
        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/attributes`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    return response
}

//***************************************************

module.exports = cds.service.impl(async function() {
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    console.log("BPA API uri: ",uri);
//    const { WorkflowInstance } = this.entities.WorkflowInstance;
//    const { TaskInstance } = this.entities.TaskInstance;

    this.on('READ', 'WorkflowInstanceRawLive', async req => {
        return await getWorkflowInstancesRawLive(req, bpa_api)
    });

    this.on('READ', 'WorkflowInstanceContextRawLive', async req => {
        return await getWorkflowInstanceContextRawLive(req,bpa_api)
    });

    this.on('READ', 'WorkflowInstanceExecutionLogRawLive', async req => {
        return await getWorkflowInstanceExecutionLogRawLive(req,bpa_api)
    });


    this.on('READ', 'TaskInstanceRawLive', async req => {
        return await getTaskInstancesRawLive(req,bpa_api)
      });

    this.on('READ', 'TaskInstanceContextRawLive', async req => {
        return await getTaskInstanceContextRawLive(req,bpa_api)
    });

    // NOTE !!!: Task attributes seem to be empty both in TSE BPA and NN BPA
    this.on('READ', 'TaskInstanceAttributesRawLive', async req => {
        return await getTaskInstanceAttributesRawLive(req,bpa_api)
    });

    // ***********

    this.on('transferLiveToDB', async(req)=>{
        console.log("...  ACTION transferLiveToDB() ...");        
        return await transferWorkflowsRawLiveToDB(req,bpa_api)
    });

    this.on('transferLiveWorkflowContextToDB', async(req)=>{
        console.log("...  ACTION transferLiveWorkflowContextToDB() ...");        
        return await transferWorkflowInstanceContextLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });
    

    this.on('testOpenType', async(req)=>{
        console.log("...  ACTION testOpenType() ...");        
        req.data["AdditionalField"] = "AdditionalFieldValue";
        return req.data;
    });

})

//**********************************************

/*
async function _getWorkflowInstances(req) {
    console.log("    entered __getWorkflowInstances");

    return bpa_api.tx(req).get("/workflow-instances");
} */

