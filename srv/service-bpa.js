const cds = require("@sap/cds");

const { callGetBpaApi } = require('./helper');

const dotenv = require('dotenv');  
const req = require("express/lib/request");
const res = require("express/lib/response");
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;  // TODO: should we use this instead?
// ---------------------------------------------------------------------------------

// TODO: for initial load, transfer everything per date range (f.ex. per month)
const findMainWorkflowsForDateRange = async (req,bpa_api,startDate,endDate) => {
// TODO: 
    /*    // select from API with: parentInstanceId = null + startedFrom + startedUpTo
    let sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=null& ... " + " ... " + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED"
    const response = await callGetBpaApi(req,bpa_api,sPath)   

    // loop through all found main workflows and transfer everything for each
    while (...)
        await transferWorkflowInstanceAllArtifacts(req,bpa_api,sWorkflowInstanceId)

*/

}


const transferWorkflowInstanceAllArtifacts = async (req,bpa_api,sWorkflowInstanceId) => {
    // TODO: traverse all children for one WF instance

    // Transfer all WF related for Main WF instance
/*  const response = await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sWorkflowInstanceId)
    await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sWorkflowInstanceId)
    await transferWorkflowInstanceAttributesLiveToRawDB(req,bpa_api,sWorkflowInstanceId)
    await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,sWorkflowInstanceId)  */

    const mainFlowResponse = await getWorkflowSingleInstanceRawLive(req,bpa_api,sWorkflowInstanceId)
    console.log(" ");
    console.log("MAIN workflow id: " + mainFlowResponse.id + " , subject: " + mainFlowResponse.subject);
    console.log("transferWorkflowInstanceAllArtifacts() - WF children for parent WF: ", sWorkflowInstanceId)
    console.log(" ")

    // Find sub WF's 
    let sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=" + sWorkflowInstanceId + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED"
    const workflowsFound = await callGetBpaApi(req,bpa_api,sPath)    

    // Iterate max 5 levels down for recursively finding WF children ???
    // For each list of WF 's found (each "level" of workflows): find direct related entities + related task list + sub WF list
    let i = 0
    while (workflowsFound[i]) {
        let sParentWFId = workflowsFound[i].id
        sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=" + sParentWFId + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED"
        var childrenResponse = await callGetBpaApi(req,bpa_api,sPath)    
        console.log("  loop i: " + i + " -> WF parent id: " + workflowsFound[i].id + "  Subject: " + workflowsFound[i].subject);

        for (let i2 = 0; i2 < childrenResponse.length; i2++) {
            var element = childrenResponse[i2];
            //console.log("    child:   " + element.id + " subject" + element.subject);

            sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=" + element.id + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED"
            childrenResponse = await callGetBpaApi(req,bpa_api,sPath)    
            console.log("      loop i2: " + i2 + " -> WF parent id: " + element.id + "  Subject: " + element.subject);
//            console.log("        childrenResponse: ", childrenResponse)

        }
        console.log(" ")
        i++
    }

        // for each WF find tasks. 
}

const recursiveFindWFChildren = async (req,bpa_api,sWorkflowInstanceId,numOfSpaces) => {
    let stringWithSpaces = ' '.repeat(numOfSpaces*5);
    numOfSpaces++
 
    const mainFlowResponse = await getWorkflowSingleInstanceRawLive(req,bpa_api,sWorkflowInstanceId)
    var sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=" + sWorkflowInstanceId + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED"
    var childrenResponse = await callGetBpaApi(req,bpa_api,sPath) 

    if (Object.keys(childrenResponse).length === 0) {  // end condition, something like no children left
        console.log(stringWithSpaces + "Current WF id: " + sWorkflowInstanceId + " , '" + mainFlowResponse.subject + "' -> NO MORE CHILDREN FOUND")
        return 
    } 
    console.log(stringWithSpaces + "Current WF id: " + sWorkflowInstanceId + " , '" + mainFlowResponse.subject + "' -> Recursion on-going, " + childrenResponse.length + " children were found: ")  // , childrenResponse)

    // Loop over found children
    let i = 0;
    while (childrenResponse[i]) {
        console.log(stringWithSpaces + "loop i: " + i + " , childrenResponse id: " + childrenResponse[i].id)
        await recursiveFindWFChildren(req,bpa_api,childrenResponse[i].id,numOfSpaces)
        i++
    }
    console.log("  ")
}



const transferWorkflowInstanceLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferWorkflowInstanceLiveToRawDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")   
    const { WorkflowInstanceRawDB } = cds.entities('bpamonitor.db') 

    let wrappedJson = {
        id: sWorkflowInstanceId,
        OrgRawResponse: JSON.stringify(response)
    }
    console.log("UPSERT WorkflowInstanceRawDB " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowInstanceRawDB, [wrappedJson]) )
    return 0
} 

const transferWorkflowInstanceContextLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/context"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferWorkflowInstanceContextLiveToRawDB() - response from Live API: ", response)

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

const transferWorkflowInstanceAttributesLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)    

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowAttributesRawDB } = cds.entities('bpamonitor.db') 

    let i = 0;
    while (response[i]) {
        console.log(" response[i]: ",response[i])
        let wrappedJson = {
            workflow_id: sWorkflowInstanceId,
            OrgRawResponse: JSON.stringify(response)
        }
        console.log("UPSERT WorkflowAttributes " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WorkflowAttributesRawDB, [wrappedJson]) )
        i++;
    }
    return 0
}

const transferWorkflowInstanceExecutionLogsLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferWorkflowExecutionLogsLiveToRawDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowExecutionLogsRawDB } = cds.entities('bpamonitor.db') 

    let wrappedJson = {
        workflow_id: sWorkflowInstanceId,
        OrgRawResponse: JSON.stringify(response)
    }
    console.log("UPSERT WorkflowExecutionLogsRawDB " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowExecutionLogsRawDB, [wrappedJson]) )
    return 0
}


// ************ NORM TRANSFER METHODS ************

// TODO: COMPLETE AND TEST THESE !!!

const transferWorkflowInstanceLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferWorkflowInstanceLiveToNormDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")   
    const { WorkflowInstanceNormDB } = cds.entities('bpamonitor.db') 
    console.log("UPSERT WorkflowInstanceNormDB " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowInstanceNormDB, [response]) )
    return 0
} 

const transferWorkflowInstanceAttributesLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)    

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowAttributesNormDB } = cds.entities('bpamonitor.db') 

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
        console.log("UPSERT WorkflowAttributesNormDB " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WorkflowAttributesNormDB, [wrappedJson]) )
        i++;
    }
    return 0
}

// TODO: ON HOLD for the moment, do this normalized exection logs later
const transferWorkflowInstanceExecutionLogsLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"
    const response = await callGetBpaApi(req,bpa_api,sPath)       

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")       
    const { WorkflowExecutionLogsNormDB } = cds.entities('bpamonitor.db') 

//    var jsonArray = [];
//    jsonArray.push({
//        "workflow_id": sWorkflowInstanceId
//    });    
    let i = 0;
    while (response[i]) {
        console.log(" response[i]: ",response[i])
        var jsonArray = [];
        jsonArray.push(response[i]);
        console.log("jsonArray: ", jsonArray)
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

        // TODO: use UPSERT.entries for passing multiple records at once
        console.log("UPSERT WorkflowExecutionLogsNormDB " + sWorkflowInstanceId + " : " + i + " to Raw DB: ")
        console.log(await UPSERT.into (WorkflowExecutionLogsNormDB, [jsonArray]) )

        i++;
    }

    //console.log("UPSERT WorkflowExecutionLog " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WorkflowInstanceExecutionLogNormDB, [wrappedJson]) )
    return 0

}

//*****************************************************************************************

const getWorkflowInstancesRawLive = async (req,bpa_api) => {
//    console.log("    entered getWorkflowInstancesRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances"
    const response = await callGetBpaApi(req,bpa_api,sPath)  // /workflow/rest/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING
    return response
}

const getWorkflowSingleInstanceRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId
    const response = await callGetBpaApi(req,bpa_api,sPath)  // /workflow/rest/v1/workflow-instances?definitionId=${SPA_WF_ID}&status=RUNNING
    return response
}

const getWorkflowInstanceContextRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceContextRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/context"
    const response = await callGetBpaApi(req,bpa_api,sPath)  

    console.log("getWorkflowInstanceContextRawLive - response: ", response)
    return response
}

const getWorkflowInstanceAttributesRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceAttributesRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)  

    return response
}

const getWorkflowInstanceExecutionLogRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceExecutionLogRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"    
    const response = await callGetBpaApi(req,bpa_api,sPath)  

    return response
}

const getTaskInstancesRawLive = async (req,bpa_api) => {
    let sPath = "/workflow/rest/v1/task-instances"
    const response = await callGetBpaApi(req,bpa_api,sPath)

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

const getTaskInstanceAttributesRawLive = async (req,bpa_api,sTaskInstanceId) => {
    console.log("    entered getTaskInstanceAttributesRawLive");
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)

/*    const response = await bpa_api.send({
        method: "GET",
//        path: `/workflow/rest/v1/task-instances/675ed1b1-5d09-11ee-96d6-eeee0a8805c0/attributes`,
        path: sPath,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    }) */
    return response
}

//*************************************************************************************************************
//*************************************************************************************************************

module.exports = cds.service.impl(async function() {
    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")
    console.log("BPA API uri: ",uri);
//    const { WorkflowInstance } = this.entities.WorkflowInstance;
//    const { TaskInstance } = this.entities.TaskInstance;


    // *****************   READ LIVE DATA FROM BPA API  *****************

    this.on('READ', 'WorkflowInstanceRawLive', async req => {
        return await getWorkflowInstancesRawLive(req, bpa_api)
    });

    this.on('READ', 'WorkflowInstanceContextRawLive', async req => {
        return await getWorkflowInstanceContextRawLive(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac") // a29af7a1-fbf8-11ee-886f-eeee0a9620a6 , cc167b39-1363-11ef-a99e-eeee0a8e69bd
    });

    this.on('READ', 'WorkflowInstanceAttributesRawLive', async req => {
        // har flere rækker med attributes end "f132e47b-0ead-11ef-a499-eeee0a9946ac"
        return await getWorkflowInstanceAttributesRawLive(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")       
    });

    this.on('READ', 'WorkflowInstanceExecutionLogRawLive', async req => {  
        return await getWorkflowInstanceExecutionLogRawLive(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")  // 46f2618f-fb02-11ee-a858-eeee0a84866a , cc167b39-1363-11ef-a99e-eeee0a8e69bd
    });

    // ****

    this.on('READ', 'TaskInstanceRawLive', async req => {
        return await getTaskInstancesRawLive(req,bpa_api)
      });

    this.on('READ', 'TaskInstanceContextRawLive', async req => {
        return await getTaskInstanceContextRawLive(req,bpa_api)
    });

    // NOTE !!!: NEED TO FIND TASK isntance ID 
    this.on('READ', 'TaskInstanceAttributesRawLive', async req => {
        return await getTaskInstanceAttributesRawLive(req,bpa_api,"2b886e44-8959-11ee-9abd-eeee0a892602")
    });

    // *****************   TRANSFER METHODS TO RAW DB  *****************

    this.on('transferWorkflowInstanceLiveToRawDB', async(req)=>{   
        return await transferWorkflowInstanceLiveToRawDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });

    this.on('transferWorkflowInstanceContextLiveToRawDB', async(req)=>{
        return await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
    });
    
    this.on('transferWorkflowInstanceAttributesLiveToRawDB', async(req)=>{
//        return await transferWorkflowInstanceAttributesLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
        // har flere rækker med attributes
        return await transferWorkflowInstanceAttributesLiveToRawDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });
    
    this.on('transferWorkflowInstanceExecutionLogsLiveToRawDB', async(req)=>{
        return await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });


    // *****************   NORMALIZED METHODS TO NORMALIZED DB   *****************

    this.on('transferWorkflowInstanceAttributesLiveToNormDB', async(req)=>{
        // har flere rækker med attributes
        return await transferWorkflowInstanceAttributesLiveToNormDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });

    this.on('transferWorkflowExecutionLogsLiveToNormDB', async(req)=>{
        return await transferWorkflowInstanceExecutionLogsLiveToNormDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });


    // *****************   MAIN LOAD METHODS   *****************

    this.on('transferWorkflowInstanceAllArtifacts', async(req)=>{
        transferWorkflowInstanceAllArtifacts(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });

    this.on('recursiveFindWFChildren', async(req)=>{
        recursiveFindWFChildren(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6",0)
//        recursiveFindWFChildren(req,bpa_api,"9c657538-fbf8-11ee-a9ad-eeee0a85e4e6")
        
    });

    // ************ MISC TESTS **********
    // test open Type
    this.on('testOpenType', async(req)=>{
        console.log("...  ACTION testOpenType() ...");        
        req.data["AdditionalField"] = "AdditionalFieldValue";
        return req.data;
    });

})



