const cds = require("@sap/cds");

const dotenv = require('dotenv');  
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;  // TODO: should we use this instead?
// ---------------------------------------------------------------------------------

const transferWorkflowInstanceAllArtifacts = async (req,bpa_api) => {

}

const transferWorkflowInstanceLiveToDB = async (req,bpa_api,sWorkflowInstanceId) => {

    // ------ READ from LIVE API ------
    let path = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/"
    const response = await bpa_api.send({
        method: "GET",
        path: path,  //  path: `/workflow/rest/v1/workflow-instances/a29af7a1-fbf8-11ee-886f-eeee0a9620a6/`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    console.log("transferWorkflowsRawLiveToDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")   
    const { WorkflowInstanceRawDB } = cds.entities('bpamonitor.db') 
    console.log("UPSERT WorkflowInstance " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowInstanceRawDB, [response]) )
    return 0
} 

const transferWorkflowInstanceContextLiveToDB = async (req,bpa_api,sWorkflowInstanceId) => {

    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/context"
    const response = await bpa_api.send({
        method: "GET",
        path: sPath,      //        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowContextRawDB } = cds.entities('bpamonitor.db') 

    let wrappedJson = {
        workflow_id: sWorkflowInstanceId,
        OrgRawResponse: JSON.stringify(response)
    }
    console.log("UPSERT WorkflowContext " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowContextRawDB, [wrappedJson]) )
    return 0
}

const transferWorkflowInstanceAttributesLiveToDB = async (req,bpa_api,sWorkflowInstanceId) => {

    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await bpa_api.send({
        method: "GET",
        path: sPath,      //        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowAttributesRawDB } = cds.entities('bpamonitor.db') 

    let i = 0;
    while (response[i]) {
        console.log(" response[i]: ",response[i])
        let wrappedJson = {
            workflow_id: sWorkflowInstanceId,
            id: response[i].id,
            label: response[i].label,
            type: response[i].type,
            value: response[i].value
        }
        console.log("UPSERT WorkflowAttributes " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WorkflowAttributesRawDB, [wrappedJson]) )
        i++;
    }

    return 0
}

const transferWorkflowInstanceExecutionLogsLiveToDB = async (req,bpa_api,sWorkflowInstanceId) => {

    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"
    const response = await bpa_api.send({
        method: "GET",
        path: sPath,      //        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowInstanceExecutionLogRawDB } = cds.entities('bpamonitor.db') 

//    var jsonArray = [];
//    jsonArray.push({
//        "workflow_id": sWorkflowInstanceId
//    });    
    let i = 0;
    while (response[i]) {
//        console.log(" response[i]: ",response[i])
        var jsonArray = [];
        jsonArray.push(response[i]);
        jsonArray[i].workflow_id = sWorkflowInstanceId

/*        let baseJson = `{
            "workflow_id": "sWorkflowInstanceId"
        }`;
        console.log("typeof baseJson: ", typeof baseJson)
        let oBaseJson = JSON.parse(baseJson)
        console.log("typeof oBaseJson: ", typeof oBaseJson)
        oBaseJson.push(response[0])  */

        console.log("   ")
        console.log(" ------------------ "); console.log(" i: ", i); console.log(" ------------------ "); 
        console.log(jsonArray);  

        //        console.log(JSON.stringify(oBaseJson));

        console.log("UPSERT WorkflowExecutionLogs " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WorkflowInstanceExecutionLogRawDB, [jsonArray]) )
        i++;
    }

    //console.log("UPSERT WorkflowExecutionLog " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowInstanceExecutionLogRawDB, [wrappedJson]) )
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

const getWorkflowInstanceAttributesRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceAttributesRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/attributes`,
        path: sPath,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    return response
}

const getWorkflowInstanceExecutionLogRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceExecutionLogRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"    
    const response = await bpa_api.send({
        method: "GET",
          path: sPath,
//        path: `/workflow/rest/v1/workflow-instances/46f2618f-fb02-11ee-a858-eeee0a84866a/execution-logs`,
//        path: `/workflow/rest/v1/workflow-instances/cc167b39-1363-11ef-a99e-eeee0a8e69bd/execution-logs`,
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

const getTaskInstanceAttributesRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getTaskInstanceAttributesRawLive");
    let sPath = "/workflow/rest/v1/task-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/attributes`,
        path: sPath,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })
    return response
}

//*************************************************************************************************************
//*************************************************************************************************************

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

    this.on('READ', 'WorkflowInstanceAttributesRawLive', async req => {
//        return await getWorkflowInstanceAttributesRawLive(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
        // har flere rækker med attributes
        return await getWorkflowInstanceAttributesRawLive(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")       
    });

    this.on('READ', 'WorkflowInstanceExecutionLogRawLive', async req => {
        return await getWorkflowInstanceExecutionLogRawLive(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });

    // ****

    this.on('READ', 'TaskInstanceRawLive', async req => {
        return await getTaskInstancesRawLive(req,bpa_api)
      });

    this.on('READ', 'TaskInstanceContextRawLive', async req => {
        return await getTaskInstanceContextRawLive(req,bpa_api)
    });

    // NOTE !!!: Task attributes seem to be empty both in TSE BPA and NN BPA
    this.on('READ', 'TaskInstanceAttributesRawLive', async req => {
        return await getTaskInstanceAttributesRawLive(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });

    // ***********

    this.on('transferWorkflowInstanceLiveToDB', async(req)=>{   
        return await transferWorkflowInstanceLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });

    this.on('transferWorkflowContextLiveToDB', async(req)=>{
        return await transferWorkflowInstanceContextLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });
    
    this.on('transferWorkflowAttributesLiveToDB', async(req)=>{
//        return await transferWorkflowInstanceAttributesLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
        // har flere rækker med attributes
        return await transferWorkflowInstanceAttributesLiveToDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });
    
    this.on('transferWorkflowExecutionLogsLiveToDB', async(req)=>{
        return await transferWorkflowInstanceExecutionLogsLiveToDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });


    // test open Type
    this.on('testOpenType', async(req)=>{
        console.log("...  ACTION testOpenType() ...");        
        req.data["AdditionalField"] = "AdditionalFieldValue";
        return req.data;
    });

})



