const res = require('express/lib/response');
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

    // TODO: check without JSON struc ???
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


const readTasksForWorkflow = async (sRootWorkflowId) => {

    let result = null; 
    const { TSHeaderNormDB } = cds.entities('bpamon.db') 

    await cds.tx (async ()=>{       
        result =  await SELECT.from(TSHeaderNormDB) .where ({       
            rootWorkflowInstanceId: { '=': sRootWorkflowId }
        }).orderBy('createdAt asc')  
    })

    return result
}

// TODO: DELETE???
const fetchWFContextFromDB = async (sRootWorkflowId,sWFDefinitionId) => {
    // TODO: 
    // a. find type3 context
    // read WFContextRAWDB????

    // Need to find WF id for specific workflow to read context

    let result = null
    const { WFHeaderRawDB, WFContextRawDB } = cds.entities('bpamon.db') 

    /*    await cds.tx (async ()=>{       
        result =  await SELECT.from(WFHeaderRawDB) .where ({       
    definitionId: { '=': "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitApprovalToSAPERP"}, 
            and: { 
                rootInstanceId: { '=': sRootWorkflowId }
            }
        })  
    })   
    if (result.length > 0) {
    }        */

/*    let query = SELECT.from(`${WFContextRawDB.orgRawResponse} as B`)
        .join(`${WFHeaderRawDB.id} as A`)
        .on('B.WORKFLOW_ID','=','A.ID')

        console.log("query: ", query)

    let resultsNew = await cds.run(query)
    console.log("fetchWFContextFromDB: resultsNew", resultsNew)  */

    
}
        
const determineTaskCommentFromContext = async (req,bpa_api,sTaskInstanceId) => {
    let sTaskComment = "text from determineTaskComment..."
    
    return sTaskComment
} 

const determineTaskCommentsType3 = async (sRootWorkflowId) => {
// TODO: 
    // a. find type3 context
//    let sWFDefinitionId = "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3"
//    let oContext = await fetchWFContextFromDB(sRootWorkflowId,sWFDefinitionId)

    // b. Traverse context for comments
    let aTaskComments = await determineTaskCommentFromContext(oContext)

}

const updateTaskCommentInDB = async (oTask) => {

    const { TSHeaderNormDB } = cds.entities('bpamon.db') 
    const result = await UPDATE (TSHeaderNormDB).where({ 
        id: oTask.id
    }).with({ taskComment: oTask.taskComment })
    console.log("updated task TSHeaderNormDB " + " with a Comment - result: ", result)

}

const writeTaskCommentsToDB = async (aTasks, aTaskCommentListToUse) => {

    console.log("aTaskCommentListToUse: ", aTaskCommentListToUse)

    for (let index = 0; index < aTasks.length; index++) {
        const oTask = aTasks[index];

        // merge task with comment
        sTaskComment = aTaskCommentListToUse[index].comment
        oTask.taskComment = sTaskComment

        // write to DB
        console.log("writeTaskCommentsToDB - oTask: ", oTask)        
        await updateTaskCommentInDB(oTask)
    }

}

const updateTaskComments = async (req,bpa_api,sRootWorkflowId,aFinalTaskCommentsList,nHighestContextTypeNr) => {
    console.log("..entered updateTaskComments... with Root WF ID:", sRootWorkflowId)

    // THIS CONTROLS COORDINATING OF THE WRITE OF TASK COMMENTS
/*	1) Read all tasks from TSHeaderNormDB in HANA DB where ROOTWORKFLOWINSTANCEID = main WF
	2) Read all necessary WF contexts. Q: WF contexts per type 1,2,3 ????
	3) For each type context:
		a) find all ApproverComments* sections
		b) determine the one with most entries
		c) filter out the ones with comment prefix "System:"
		d) sort by date	
		e) assign comments to corresponding tasks     */

    // 1. Read all tasks
    let aTasks = await readTasksForWorkflow(sRootWorkflowId)
    console.log("updateTaskComments - aTasks: ", aTasks)

    // TODO: !!! Note the latest type X available as all the comments 
    // - might need to store comments array for all 3 types and then choose the relevant one
    let aTaskCommentListToUse = []
    switch (nHighestContextTypeNr) {
        case 3:
            console.log("nHighestContextTypeNr. 3", nHighestContextTypeNr)
            aTaskCommentListToUse = aFinalTaskCommentsList
            break;
        case 2:
            console.log("nHighestContextTypeNr. 2", nHighestContextTypeNr)
            // TODO:
            break;
        case 1:
            console.log("nHighestContextTypeNr. 1", nHighestContextTypeNr)
            // TODO: 
            break;
        default:
            console.log("nHighestContextTypeNr. DEFAULT: ", nHighestContextTypeNr)
            break;
    }

    console.log("updateTaskComments - aTaskCommentListToUse: ", aTaskCommentListToUse)
    await writeTaskCommentsToDB(aTasks,aTaskCommentListToUse)

    // 2. Read WF contexts
//    let aType1WFContext = await determineTaskContext()

//  TODO: note type 2 , there can be several group approvers
//  let aType2WFContext = await determineTaskContext()

// TODO: type 3 - can be infinite approvers
//    let aTasksCommentsType3 = await determineTaskCommentsType3(sRootWorkflowId)
//    console.log("aTasksCommentsType3: ", aTasksCommentsType3)

    // 3. Process contexts and assign comments to task

    // 



//*********************************************************************************
    
    return 0
}

// *******************************************************

module.exports = {
    loadAllTaskHeaderHANADBJsonData,loadWorkflowAllExeLogsHANADBJsonData,loadWorkflowAllContextHANADBJsonData,loadWorkflowHeaderHANADBJsonData, 
    transferSingleWfHanaDbRawToNorm, transferWorkflowHeaderLiveToNormDB, transferWorkflowAttributesLiveToNormDB, transferWorkflowExecutionLogsLiveToNormDB, transferTaskHeaderLiveToNormDB,
    updateTaskComments, fetchWFContextFromDB
}

