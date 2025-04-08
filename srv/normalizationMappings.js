// *******************************************************************************
// Normalization mapping helper implementation file - normalizationMappings.js
// Currently covers:
// - implementation of read from HANA DB raw to HANA DB normalized tables
// - implementation of task comment updates
// *******************************************************************************

const res = require('express/lib/response');
const { callGetBpaApi, storeErrorLoadLogEntry } = require('./helper');
const { log } = require('@sap/cds');
//const { Logger } = require('@cap-js/cds-types/apis/log');
const LOG = cds.log('bpamoncap'); // use custom logger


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

    try {
        console.log("     UPSERT WFHeaderNormDB " + sHanaDbWorkflowId + " to DB: ", await UPSERT.into (WFHeaderNormDB, jsonArray) )
    } catch (e) {
        LOG.error("ERROR at UPSERT WFHeaderNormDB " + sHanaDbWorkflowId + " to DB - ", e)
    }

    return 0
}


const loadWorkflowHeaderHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFHeaderRawDB) .where ({ id: sWorkflowInstanceId })
    })

    if (result.length === 0) {
        return []
    }

    let sTemp = JSON.stringify(result[0].orgRawResponse)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute

    let aJsonStruc = JSON.parse(sOutput)

    return aJsonStruc
}

const loadWorkflowAllContextHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFContextRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFContextRawDB) .where ({ workflow_id: sWorkflowInstanceId })
    })

    if (result.length === 0) {
        return []
    }

    let sFullContextOutput = ""; let i = 0
    result.forEach(element => {

//        let sTemp = JSON.stringify(element.orgRawResponse)
//        sTemp = sTemp.replace(/\\"/g, '"');
//        let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute        

//        console.log("element.orgRawResponse: ", element.orgRawResponse)

//        oJsonOutput = JSON.parse(element.orgRawResponse)
//        console.log("JSON parsed element.orgRawResponse: ", oJsonOutput)

        sFullContextOutput = sFullContextOutput + element.orgRawResponse

//        console.log("i: ", i)
/*        console.log("sFullContextOutput: ")
        console.log(" ", sFullContextOutput)
        console.log("length: ",sFullContextOutput.length) */
        i++   
    });

    let oFullContextOutput = JSON.parse(sFullContextOutput)
//    console.log(" "); console.log("FINAL sFullContextOutput length: ", sFullContextOutput.length)

    /*    console.log("typeof sFullContextOutput: ", typeof sFullContextOutput)
    console.log("typeof oFullContextOutput: ", typeof oFullContextOutput)
    console.log(" ")
    console.log("loadWorkflowAllContextHANADBJsonData - FINAL oFullContextOutput: ")
    console.log(oFullContextOutput); console.log(" ") */

    return oFullContextOutput

/*    let sTemp = JSON.stringify(result[0].orgRawResponse)
//    console.log("sTemp: ", sTemp)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute
//    console.log("HANA response WF CONTEXT sOutput: ")
//    console.log(sOutput)
    return sOutput     */

    // check without JSON struc ???
/*    let aJsonStruc = JSON.parse(sOutput)
    console.log("WF Context aJsonStruc: ", aJsonStruc)
    return aJsonStruc */

}

const loadWorkflowAllExeLogsHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFExecutionLogsRawDB } = cds.entities('bpamon.db') 

    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFExecutionLogsRawDB) .where ({ workflow_id: sWorkflowInstanceId })
    })

    if (result.length === 0) {
//        console.log("..loadWorkflowAllExeLogsHANADBJsonData - WARNING! WF Exe.logs data for id " + sWorkflowInstanceId + " not found in HANA DB")
        return []
    }

    let aOutput = []
    let oJsonOutput = null
    result.forEach(element => {

//        let sTemp = JSON.stringify(element.orgRawResponse)
//        sTemp = sTemp.replace(/\\"/g, '"');
//        let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute        

        oJsonOutput = JSON.parse(element.orgRawResponse)
        aOutput.push(oJsonOutput)
    });

//    console.log(" "); console.log("aOutput: ", aOutput)
    return aOutput


    /*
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
    return oJsonOutput */
}

const loadAllTaskHeaderHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { TSHeaderRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(TSHeaderRawDB) .where ({ workflowId: sWorkflowInstanceId })
    })

    if (result.length === 0) {
//        console.log("..loadAllTaskHeaderHANADBJsonData - WARNING! Task Header data for id " + sWorkflowInstanceId + " not found in HANA DB")
        return []
    }

    let aOutput = []
    let oJsonOutput = null
    result.forEach(element => {
        oJsonOutput = JSON.parse(element.orgRawResponse)
        aOutput.push(oJsonOutput)
    });

    return aOutput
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

    try {
        console.log("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to Raw DB: ", await UPSERT.into (WFHeaderNormDB, [response]) )
    } catch (e) {
        LOG.error("ERROR at UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to DB - ", e)
    }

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
        try {
            console.log("     UPSERT WorkflowAttributesNormDB " + sWorkflowInstanceId + " : " + i + " to Raw DB: ", await UPSERT.into (WFAttributesNormDB, [wrappedJson]) )
        } catch (e) {
            LOG.error("ERROR at UPSERT WorkflowAttributesNormDB " + sWorkflowInstanceId + " : " + i + " to Raw DB - ", e);
        }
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
    try {
        const sResult = await UPSERT.into (WFExecutionLogsNormDB).entries(jsonArray)
        console.log("     UPSERT WFExecutionLogsNormDB " + sWorkflowInstanceId + " to Norm DB - result: ", sResult )
    } catch (e) {
        LOG.error("ERROR at UPSERT WFExecutionLogsNormDB " + sWorkflowInstanceId + " to Norm DB - ", e)
    }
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
    try {
        console.log("     UPSERT TSHeaderNormDB " + sTaskInstanceId + " to Raw DB: ", await UPSERT.into (TSHeaderNormDB, [response]) )
    } catch (e) {
        LOG.error("ERROR at UPSERT TSHeaderNormDB " + sTaskInstanceId + " to Raw DB - ", e)
    }
    return 0
} 


const readTasksForWorkflow = async (sRootWorkflowId) => {

    let result = []; let resultSubmitTasks = null; 
    let resultType1AllTasks = null; let resultType2Tasks = null; let resultType3Tasks = null

    const { TSHeaderNormDB } = cds.entities('bpamon.db') 

    // Read all tasks
/*    await cds.tx (async ()=>{       
        result =  await SELECT.from(TSHeaderNormDB) .where ({       
            rootWorkflowInstanceId: { '=': sRootWorkflowId }, 
            and: { processor: { '!=': null } }
        }).orderBy('createdAt asc')  
    }) */
// *********************************************************************

    // Read submit to Approval tasks
    await cds.tx (async ()=>{       
        resultSubmitTasks =  await SELECT.from(TSHeaderNormDB) .where ({ rootWorkflowInstanceId: { '=': sRootWorkflowId }, and: { 
                processor: { '!=': null },
                and: { workflowDefinitionId: { '=': 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitToApproval' } }     
            }       
        }).orderBy('createdAt asc')  
    })

    // Read type 1 tasks
    await cds.tx (async ()=>{       
        resultType1AllTasks =  await SELECT.from(TSHeaderNormDB) .where ({ rootWorkflowInstanceId: { '=': sRootWorkflowId }, and: { 
                processor: { '!=': null },
                and: { workflowDefinitionId: { '=': 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType1' } }
            }            
        }).orderBy('createdAt desc')  // READ DESCENDING AS we only want the latest task
    })

    

    // Read type 2 tasks
    await cds.tx (async ()=>{       
        resultType2Tasks =  await SELECT.from(TSHeaderNormDB) .where ({ rootWorkflowInstanceId: { '=': sRootWorkflowId }, and: { 
                processor: { '!=': null },
                and: { workflowDefinitionId: { '=': 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType2' } }
            }            
        }).orderBy('createdAt asc')  
    })

    // Read type 3 tasks
    await cds.tx (async ()=>{       
        resultType3Tasks =  await SELECT.from(TSHeaderNormDB) .where ({ rootWorkflowInstanceId: { '=': sRootWorkflowId }, and: { 
                processor: { '!=': null },
                and: { workflowDefinitionId: { '=': 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3' } }
           }            
        }).orderBy('createdAt asc')  
    })
    
// EXAMPLE:
/* SELECT.from('Foo') .where ({ name: {like:'%foo%'}, and: {
    kind: { in: kinds },
    or: { ratio: { between: min, and: max },
      or: { stock: { '>=': stock } }
     }
 }}) */


    if (resultSubmitTasks.length > 0)  { result.push(...resultSubmitTasks) }
    if (resultType1AllTasks.length > 0) { result.push(...[resultType1AllTasks[0]]) }   // only the latest task of type 1 is relevant 
    if (resultType2Tasks.length > 0) { result.push(...resultType2Tasks) }  
    if (resultType3Tasks.length > 0) { result.push(...resultType3Tasks) }  

    return result
}


const updateTaskCommentInDB = async (req,oTask,sRootWorkflowId,sGlobalLoadLoggingId,bShowUpdatesInLog,sLoadType) => {

    const { TSHeaderNormDB } = cds.entities('bpamon.db') 

    try {
        const result = await UPDATE (TSHeaderNormDB).where({ 
            id: oTask.id
        }).with({ taskComment: oTask.taskComment })
    
        if (bShowUpdatesInLog) { console.log("updated task TSHeaderNormDB " + " with a Comment - result: ", result) }  

    } catch (e) {
        // 20250306 INSERT error in ERROR LOG TABLE
        const sErrorMessage = "ERROR at UPDATE TSHeaderNormDB taskComment field - TS ID: " + oTask.id + " - " + e
        LOG.error(sErrorMessage)
        const sWorkflowInstanceId = oTask.workflowInstanceId
        await storeErrorLoadLogEntry(req,sGlobalLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
    }

}

const writeTaskCommentsToDB = async (req,aTasksInDBCompleted, aTaskCommentListToUse,sRootWorkflowId,sGlobalLoadLoggingId,bShowUpdatesInLog,sLoadType) => {

    for (let index = 0; index < aTasksInDBCompleted.length; index++) {
        const oTaskInDBCompleted = aTasksInDBCompleted[index];

        if (typeof aTaskCommentListToUse[index] !== "undefined") {
            // merge task with comment
            sTaskComment = aTaskCommentListToUse[index].comment
            oTaskInDBCompleted.taskComment = sTaskComment

            // write to DB
            await updateTaskCommentInDB(req,oTaskInDBCompleted,sRootWorkflowId,sGlobalLoadLoggingId,bShowUpdatesInLog,sLoadType)
        } 
        else {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "WARNING - Task comment is missing (func writeTaskCommentsToDB). Task ID: " + oTaskInDBCompleted.id
            LOG.warn(sErrorMessage)
            const sWorkflowInstanceId = oTaskInDBCompleted.workflowInstanceId
            await storeErrorLoadLogEntry(req,sGlobalLoadLoggingId,"WARNING",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
        }
    }

}

const updateTaskComments = async (req,bpa_api,sRootWorkflowId,aFinalTaskCommentsList,sGlobalLoadLoggingId,bShowUpdatesInLog,sLoadType) => {

    // OVERALL PROCESS FOR TASK COMMENTS
/*	1) Read all completed tasks from TSHeaderNormDB in HANA DB where ROOTWORKFLOWINSTANCEID = main WF and processor != null
	2) Read all necessary WF contexts from BPA API. WF contexts per type 1,2,3. NOTE! This is performed in main file during traversal of WF CONTEXT for building "GENCONTEXT" data
	  2.1) For each type context:
		a) find all AppendComments* sections
		b) determine the one with most entries
		c) filter out the ones with comment prefix "System:"
		d) sort by date	
		e) assign comments to corresponding tasks     */

    // 1. Read all tasks
    let aTasksInDBCompleted = await readTasksForWorkflow(sRootWorkflowId)  // sorted ascending
    let aTaskCommentListToUse = aFinalTaskCommentsList  

    // TODO: REMOVE AGAIN - 20250407
    console.log("...sLoadType: " + sLoadType  + " - aTaskCommentListToUse - entries: " + aTaskCommentListToUse.length + " , aTasksInDBCompleted to enrich - entries: " + aTasksInDBCompleted.length)

    if ( (aTaskCommentListToUse.length !== 0) && (aTasksInDBCompleted.length !== 0) ) {
        await writeTaskCommentsToDB(req,aTasksInDBCompleted,aTaskCommentListToUse,sRootWorkflowId,sGlobalLoadLoggingId,bShowUpdatesInLog,sLoadType)
    } 
/*    else {
        if (aTasksInDBCompleted.length === 0) {
            console.log("No processed tasks, skipping Task comment write")
        }
        if (aTaskCommentListToUse.length === 0) {
            console.log("No task comments available to assign, skipping Task comment write")
        }
    } */

    //printOutHANADBTasksForAnalysis(sRootWorkflowId)

//*********************************************************************************
    
    return 0
}

const printOutHANADBTasksForAnalysis = async (sRootWorkflowId) => {
    const { TSHeaderNormDB } = cds.entities('bpamon.db') 
    let resultAllTasks = null

    // Read submit to Approval tasks
    await cds.tx (async ()=>{       
        resultAllTasks =  await SELECT.from(TSHeaderNormDB) .where ({ rootWorkflowInstanceId: { '=': sRootWorkflowId }, and: { 
                processor: { '!=': null }
                //,
                //and: { workflowDefinitionId: { '=': 'eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitToApproval' } }     
            }       
        }).orderBy('createdAt asc')  
    })
    console.log(" ALL TASKS for ROOT WF " + sRootWorkflowId + " : " + resultAllTasks)

}

// *******************************************************

module.exports = {
    loadAllTaskHeaderHANADBJsonData,loadWorkflowAllExeLogsHANADBJsonData,loadWorkflowAllContextHANADBJsonData,loadWorkflowHeaderHANADBJsonData, 
    transferSingleWfHanaDbRawToNorm, transferWorkflowHeaderLiveToNormDB, transferWorkflowAttributesLiveToNormDB, transferWorkflowExecutionLogsLiveToNormDB, transferTaskHeaderLiveToNormDB,
    updateTaskComments
}

