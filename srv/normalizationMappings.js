const { callGetBpaApi } = require('./helper');


// ************ NORMALIZATION MAPPING and STORAGE METHODS ************

const transferWorkflowHeaderLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferWorkflowHeaderLiveToNormDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    await cds.connect.to("customBpaMonitor")   
    const { WFHeaderNormDB } = cds.entities('bpamon.db') 
    console.log("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WFHeaderNormDB, [response]) )
    return 0
} 

const transferWorkflowAttributesLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)    

    // ------ WRITE TO DB ------
    await cds.connect.to("customBpaMonitor")       
    const { WFAttributesNormDB } = cds.entities('bpamon.db') 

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
        console.log("     UPSERT WorkflowAttributesNormDB " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WFAttributesNormDB, [wrappedJson]) )
        i++;
    }
    return 0
}

const transferWorkflowExecutionLogsLiveToNormDB = async (req,bpa_api,sWorkflowInstanceId) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs"
    const response = await callGetBpaApi(req,bpa_api,sPath)       

    // ------ WRITE TO DB ------
    await cds.connect.to("customBpaMonitor")       
    const { WFExecutionLogsNormDB } = cds.entities('bpamon.db') 

    let i = 0;
    let jsonArray = [];   
    while (response[i]) {     
//        const sExecutionLogId = response[i].id
        jsonArray.push(response[i]);
        jsonArray[i].workflow_id = sWorkflowInstanceId

        i++;
    }
//    console.log(await UPSERT.into (WFExecutionLogsNormDB, [jsonArray]) )

    const sResult = await UPSERT.into (WFExecutionLogsNormDB).entries(jsonArray)
    console.log("     UPSERT WFExecutionLogsNormDB " + sWorkflowInstanceId + " to Norm DB - result: ", sResult )
    return 0
}

const transferTaskHeaderLiveToNormDB = async (req,bpa_api,sTaskInstanceId) => {
    // ------ READ from LIVE API ------
//    let sPath = "/workflow/rest/v1/task-instances?workflowInstanceId=" + sWorkflowInstanceId + "/"
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/"
    const response = await callGetBpaApi(req,bpa_api,sPath)
    console.log("transferTaskHeaderLiveToNormDB() - response from Live API: ", response)

    // ------ WRITE TO DB ------
    await cds.connect.to("customBpaMonitor")   
    const { TSHeaderNormDB } = cds.entities('bpamon.db') 
    console.log("     UPSERT TSHeaderNormDB " + sTaskInstanceId + " to Raw DB: ", await UPSERT.into (TSHeaderNormDB, [response]) )
    return 0
} 

// *******************************************************

module.exports = {
    transferWorkflowHeaderLiveToNormDB, transferWorkflowAttributesLiveToNormDB, transferWorkflowExecutionLogsLiveToNormDB, transferTaskHeaderLiveToNormDB
}

