const { callGetBpaApi } = require('./helper');

// ************ NORMALIZATION MAPPING - HANA DB RAW to HANA DB NORM ****************

const transferSingleWfHanaDbRawToNorm = async (req,bpa_api,sHanaDbWorkflowId) => {

    const sCreatedInDbAt = req.timestamp
    const sUpdatedInDbAt = null   

    // read orgRawResponse field from HANA DB 
    const result = await loadWorkflowHeaderHANADBJsonData(req,bpa_api,sHanaDbWorkflowId)
    console.log("transferSingleHanaDbRawWfToNorm result: ", result)

    if (result.length === 0) {
        console.log("transferSingleHanaDbRawWfToNorm - WF not found in HANA DB. Not upating Norm DB table")
        return 0
    }

    // --------------------------------------------------
    // Store normalized entry in DB with CREATE timestamp
    // --------------------------------------------------
    const { WFHeaderNormDB } = cds.entities('bpamon.db') 
    let jsonArray = [];   
    jsonArray.push(result);
    jsonArray[0].createdInDbAt = sCreatedInDbAt
    jsonArray[0].updatedInDbAt = sUpdatedInDbAt
    console.log("     UPSERT WFHeaderNormDB " + sHanaDbWorkflowId + " to DB: ", await UPSERT.into (WFHeaderNormDB, jsonArray) )

    return 0
}


const loadWorkflowHeaderHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 
    
    console.log("entered loadWorkflowHeaderHANADBJsonData - sWorkflowInstanceId: ", sWorkflowInstanceId)
    console.log(" ")
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFHeaderRawDB) .where ({ id: sWorkflowInstanceId })
    })

    if (result.length === 0) {
        console.log("loadWorkflowHeaderHANADBJsonData - WARNING! WF header data for id " + sWorkflowInstanceId + " not found in HANA DB")
        return []
    }

    let sTemp = JSON.stringify(result[0].orgRawResponse)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute

    let aJsonStruc = JSON.parse(sOutput)

// FOR TEST: code for provoking checksum error:
//aJsonStruc = result[0].status

    return aJsonStruc
}

const loadWorkflowAllExeLogsHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId,bNoJson) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFExecutionLogsRawDB } = cds.entities('bpamon.db') 

    console.log("sWorkflow ID: ", sWorkflowInstanceId)
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
//        result =  await SELECT.from(WFExecutionLogsRawDB) .where ({ workflow_id: sWorkflowInstanceId, id: sWFExecutionLogId })
        result =  await SELECT.from(WFExecutionLogsRawDB) .where ({ workflow_id: sWorkflowInstanceId })
    })

    console.log(" ")
    console.log("loadWorkflowAllExeLogsHANADBJsonData - select result: ", result)

    /* if (sWFExecutionLogId.includes("153590")) {
        console.log(" ")
        console.log("BEFORE stringify...result[0].orgRawResponse: ")
        console.log(result[0].orgRawResponse)        
    } */

    if (bNoJson) { // for execution logs there may be nested JSON with escape chars that introduces unwanted artifacts for checksum algorithms
// TODO: need to add all the orgRawResponse fields together in array
        let aOutput = []
        result.forEach(element => {
            aOutput.push(element.orgRawResponse)            
        });
        console.log("aOutput: ", aOutput)
        return aOutput
//        return result[0].orgRawResponse
    }

    let sTemp = JSON.stringify(result[0].orgRawResponse)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute

    let oJsonOutput = null
    try {
        oJsonOutput = JSON.parse(sOutput)        

    } catch (error) {
        console.log(" ")
        console.log("  * BEFORE JSON.parse: ")
        console.log(sOutput)
        console.log(" ")

        console.log("  * ERROR creating JSON object for EXECUTION LOG checksum test in loadWorkflowExeLogHANADBJsonData() !!! ")
        console.log("  * FOR Workflow id: " + sWorkflowInstanceId + " , Execution log id: " + sWFExecutionLogId)
        console.log("  * system error dump: ", error)
        console.log("  * -> Setting oJsonOutput to null and SKIPPING this single execution log check");
        console.log("  * CONTINUING PROCESS...")
        console.log("-------------------------------------------------------------------------")
        oJsonOutput = null
    }
    return oJsonOutput
}


// ************ NORMALIZATION MAPPING FROM BPA LIVE and STORAGE METHODS ************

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

    let i = 0;
    let jsonArray = [];   
    while (response[i]) {     
        jsonArray.push(response[i]);
        jsonArray[i].workflow_id = sWorkflowInstanceId

        i++;
    }
//    console.log(await UPSERT.into (WFExecutionLogsNormDB, [jsonArray]) )

    const { WFExecutionLogsNormDB } = cds.entities('bpamon.db') 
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
    loadWorkflowAllExeLogsHANADBJsonData,loadWorkflowHeaderHANADBJsonData, transferSingleWfHanaDbRawToNorm, transferWorkflowHeaderLiveToNormDB, transferWorkflowAttributesLiveToNormDB, transferWorkflowExecutionLogsLiveToNormDB, transferTaskHeaderLiveToNormDB
}

