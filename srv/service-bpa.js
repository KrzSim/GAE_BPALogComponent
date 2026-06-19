// *****************************************************************
// Main service implementation file - service-bpa.js
// Covers implementation of entity and transfer actions
// *****************************************************************

const cds = require("@sap/cds");
//const { callGetBpaApi, getNrHttpErrors, resetErrorAndRetryCounters, setMaxRetryValue, storeErrorLoadLogEntry, resetLogErrorCounter } = require('./helper');
const { callGetBpaApi, storeErrorLoadLogEntry, resetLogErrorCounter } = require('./helper');
const { calcChecksum, compareChecksums, getChecksumStats, calcChecksumNoJson, initChecksumCounters } = require('./checksumCalc');
const { loadAllTaskHeaderHANADBJsonData,loadWorkflowAllExeLogsHANADBJsonData,loadWorkflowAllContextHANADBJsonData,loadWorkflowHeaderHANADBJsonData,
        transferSingleWfHanaDbRawToNorm, transferWorkflowHeaderLiveToNormDB, transferWorkflowAttributesLiveToNormDB, transferWorkflowExecutionLogsLiveToNormDB, transferTaskHeaderLiveToNormDB,
        updateTaskComments, fetchWFContextFromDB } = require('./normalizationMappings');
const { getTaskHeaderVirtualNorm, getTaskHeaderVirtualNorm2 } = require('./getSingleEntities');
const { getDbPoolStatsInfo } = require('./dbpool-check');

const dotenv = require('dotenv');  
const req = require("express/lib/request");
const res = require("express/lib/response");
const { update } = require("@sap/cds/libx/_runtime/hana/execute");
dotenv.config();
//const uri = process.env.BPA_CONNECTION_STRING;  // Option to use this instead?

const LOG = cds.log('bpamoncap') // use custom logger

//let nWFHeaderCount = 0              // for counting all workflows part of one main flow
//let nWFHeaderMassTotalCount = 0     // for counting all workflows across several main flows (f.ex. for a complete initial load)
//let nWFExecutionLogCount = 0
//let nTaskCount = 0

/*let aTaskCommentsListSubmitToApproval = []
let aTaskCommentsListType1 = []
let aTaskCommentsListType2 = []
let aTaskCommentsListType3 = [] */
//let aFinalTaskCommentsList = [] 
//let nHighestContextTypeNr = 0

//let sGlobalLoadLoggingId = null


// *****************************************************************************
// *** UNIT TESTS ***

const loadTaskHeaderHANADBJsonData = async (req,bpa_api,sTaskInstanceId) => {
        await cds.connect.to("customBpaMonitor")   
        const { TSHeaderRawDB } = cds.entities('bpamon.db') 
        
        let result = null
        await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
            result =  await SELECT.from(TSHeaderRawDB) .where ({ id: sTaskInstanceId })
        })
    
        let sTemp = JSON.stringify(result[0].orgRawResponse)
        sTemp = sTemp.replace(/\\"/g, '"');
        let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute
    
        let aJsonStruc = JSON.parse(sOutput)
        return aJsonStruc
    }

const loadTaskContextHANADBJsonData = async (req,bpa_api,sTaskInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { TSContextRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(TSContextRawDB) .where ({ id: sTaskInstanceId })
    })

    let sTemp = JSON.stringify(result[0].orgRawResponse)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute

    let aJsonStruc = JSON.parse(sOutput)
    return aJsonStruc
}

/*
const loadWorkflowHeaderHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFHeaderRawDB) .where ({ id: sWorkflowInstanceId })
    })

    if (result.length === 0) {
        console.log("WARNING! WF header data for id " + sWorkflowInstanceId + " not found in HANA DB - (function loadWorkflowHeaderHANADBJsonData())")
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
*/

const loadWorkflowAttrHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFAttributesRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFAttributesRawDB) .where ({ workflow_id: sWorkflowInstanceId })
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

const loadWorkflowContextHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId,sWFContextCounterId) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFContextRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFContextRawDB) .where ({ workflow_id: sWorkflowInstanceId, counter: sWFContextCounterId })
    })

    let sTemp = JSON.stringify(result[0].orgRawResponse)
//    console.log("sTemp: ", sTemp)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute
//    console.log("HANA response WF CONTEXT sOutput: ")
//    console.log(sOutput)
    return sOutput

    // check without JSON struc ???
/*    let aJsonStruc = JSON.parse(sOutput)
    console.log("WF Context aJsonStruc: ", aJsonStruc)
    return aJsonStruc */

}


const loadWorkflowExeLogHANADBJsonData = async (req,bpa_api,sWorkflowInstanceId,sWFExecutionLogId,bNoJson) => {
    await cds.connect.to("customBpaMonitor")   
    const { WFExecutionLogsRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result =  await SELECT.from(WFExecutionLogsRawDB) .where ({ workflow_id: sWorkflowInstanceId, id: sWFExecutionLogId })
    })

    /* if (sWFExecutionLogId.includes("153590")) {
        console.log(" ")
        console.log("BEFORE stringify...result[0].orgRawResponse: ")
        console.log(result[0].orgRawResponse)        
    } */

    if (bNoJson) { // for execution logs there may be nested JSON with escape chars that introduces unwanted artifacts for checksum algorithms
        return result[0].orgRawResponse
    }

    let sTemp = JSON.stringify(result[0].orgRawResponse)
    sTemp = sTemp.replace(/\\"/g, '"');
    let sOutput = sTemp.slice(1,sTemp.length-1) // remove first and last double qoute

    let oJsonOutput = null
    try {
        oJsonOutput = JSON.parse(sOutput)        

    } catch (error) {
        LOG.error(" ")
        LOG.error("  * BEFORE JSON.parse: ")
        LOG.error(sOutput)

        LOG.error("  * ERROR creating JSON object for EXECUTION LOG checksum test in loadWorkflowExeLogHANADBJsonData() !!! ")
        LOG.error("  * FOR Workflow id: " + sWorkflowInstanceId + " , Execution log id: " + sWFExecutionLogId)
        LOG.error("  * system error dump: ", error)
        LOG.error("  * -> Setting oJsonOutput to null and SKIPPING this single execution log check");
        LOG.error("  * CONTINUING PROCESS...")
        LOG.error("-------------------------------------------------------------------------")
        oJsonOutput = null
    }
    return oJsonOutput
}

 
const testTransferToHanaSingleWfContext = async (req,bpa_api) => {
    // test prep
    const sWorkflowInstanceId = "f132e47b-0ead-11ef-a499-eeee0a9946ac"

    // Load checksums for one specific workflow and task and all related types from SAP BPA API
    const aAPIWfContextJson = await getWorkflowInstanceContextRawLive(req,bpa_api,sWorkflowInstanceId)
    const aAPIWfContextChecksum = calcChecksum(aAPIWfContextJson)
    LOG.info("aAPIWfContextJson : ", aAPIWfContextJson)
    LOG.info("aAPIWfContextChecksum: ", aAPIWfContextChecksum)

    // Transfer WF data to HANA DB
    await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sWorkflowInstanceId)
    LOG.info("workflow context for " + sWorkflowInstanceId + " transferred to HANA DB...")

    // Load checksums for one specific workflow and task and all related types from HANA DB
    const aHANADBWfContextJson = await loadWorkflowContextHANADBJsonData(req,bpa_api,sWorkflowInstanceId)
    const aHANADBWfContextChecksum = calcChecksum(aHANADBWfContextJson)
    LOG.info("aHANADBWfContextChecksum: ", aHANADBWfContextChecksum)

    // Compare checksums: SAP BPA API vs HANA DB
    if (aAPIWfContextChecksum === aHANADBWfContextChecksum) { return true } else { return false }
}    

const testTransferToHanaSingleObjects = async (req,bpa_api) => {
    // read single data instance for each entity type (WF and Task Header, context etc)
    // ...and calc checksum for each entity/object instance read. so we have covered all entity types
    // call initLoadBPALogDataForDateRange (the method which is tested)
    // read same instances from HANA DB
    // ...and calc checksum for each entity/object instance read. so we have covered all entity types
    // compare checksums

    const resultWfHeaderSuccess = await testTransferToHanaSingleWfHeader(req,bpa_api)
    if (resultWfHeaderSuccess) LOG.info("WF Header: TEST SUCCESS!!!")
    else LOG.info("WF Header: TEST FAILED !")
    LOG.info(" "); LOG.info(" ")

    const resultWfContextSuccess = await testTransferToHanaSingleWfContext(req,bpa_api)
    if (resultWfContextSuccess) LOG.info("WF Context: TEST SUCCESS!!!")
    else LOG.info("WF Context: TEST FAILED !")

    // Note: next step could be adding checksum test like: const wfContextChecksum = await loadWorkflowContextChecksum
}


// **************************************************************************************
// ---------------------------------------------------------------------------------

// ****** METHOD 1: TRAVERSAL from Root WF to child objects, one WF at a time

const calcCurrentDateTime = async () => {
    const date = new Date();
    const sCurrentDateFormatted = date.getFullYear() + ("0" + (date.getMonth() + 1)).slice(-2) + ("0" + date.getDate()).slice(-2) + ("0" + date.getHours() ).slice(-2) + ("0" + date.getMinutes()).slice(-2) + ("0" + date.getSeconds()).slice(-2);
    return sCurrentDateFormatted
}


const convertDateTimeToTimestamp = async (sDateTime) => {
//    const sConvertedDateTime = sDateTime.substring(0,4) + "-" + sDateTime.substring(4,6) + "-" + sDateTime.substring(6,8) 
//    + "T" + sDateTime.substring(8,10) + ":" + sDateTime.substring(10,12) + ":" + sDateTime.substring(12,14) + "000Z"
    // NOTE: for our purposes milliseconds should not be added
    const sConvertedDateTime = sDateTime.substring(0,4) + "-" + sDateTime.substring(4,6) + "-" + sDateTime.substring(6,8) 
    + "T" + sDateTime.substring(8,10) + ":" + sDateTime.substring(10,12) + ":" + sDateTime.substring(12,14) + "Z"    

    const sRealDate = new Date(sConvertedDateTime)
    const sTimestampDateTime = sRealDate.getTime()

    return sTimestampDateTime
}

const storeWorkflowLoadLogEntry = async (req,sStartDateTime,sEndDateTime,sLoadType,nNrErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,sWfLevelsIncluded,sLoadStatus,sLoadLoggingId) => {

    const currentDate = new Date();
    const sCreatedInDbAtTimestamp = currentDate.getTime();
    sTimestampStartDateTime = await convertDateTimeToTimestamp(sStartDateTime)
    sTimestampEndDateTime = await convertDateTimeToTimestamp(sEndDateTime)

    let sLoadTypeDesc = ""
    if (sLoadType === "I") { sLoadTypeDesc = "INITIAL" } else { sLoadTypeDesc = "DELTA" }
    let wrappedJson = null

    if (sLoadStatus === "STARTED") {
        wrappedJson = {
            createdInDbAt: sCreatedInDbAtTimestamp,      // log entry creation time
            loadtype: sLoadType,                      // INITIAL vs DELTA
            loadtypeDesc: sLoadTypeDesc,
            loadStatus: sLoadStatus,
            intervalStartDateTime: sTimestampStartDateTime, 
            intervalEndDateTime:  sTimestampEndDateTime,
            loadCompletedEntry: false,
            nrErrors: 0,
            maxRetries: 0,
            executionTime: 0,
            logComment: sLogComment,
            wfLevelsIncluded: sWfLevelsIncluded
        }    
    } else {
        wrappedJson = {
            createdInDbAt: sCreatedInDbAtTimestamp,      // log entry creation time
            loadtype: sLoadType,                      // INITIAL vs DELTA
            loadtypeDesc: sLoadTypeDesc,
            loadStatus: sLoadStatus,
            intervalStartDateTime: sTimestampStartDateTime, 
            intervalEndDateTime:  sTimestampEndDateTime,
            loadCompletedEntry: true,
            nrErrors: nNrErrors,
            maxRetries: nMaxRetriesPerformed,
            executionTime: nExecutionTimeUsed,
            logComment: sLogComment,
            wfLevelsIncluded: sWfLevelsIncluded
        }    
    }


    const { LoadLogging } = cds.entities('bpamon.db') 

    try {
        const result = await INSERT.into (LoadLogging, [wrappedJson])    

        if (sLoadStatus === "STARTED") {
            const entries = [...result]
//            sGlobalLoadLoggingId = entries[0].ID
            sLoadLoggingId = entries[0].ID
    //        console.log(" storeWorkflowLoadLogEntry - written info: ", entries)
    //        console.log(" storeWorkflowLoadLogEntry - ID written: ", entries[0].ID)*/
        }

    } catch(e) {
        console.log("ERROR INSERT.into LoadLogging for " + sLoadType + " - load interval: " + sTimestampStartDateTime + " - " + sTimestampEndDateTime)
    }

    return sLoadLoggingId
}


const fetchLastNewWorkflowLoadDateTime = async () => {

    let result = null
    // fetch the last INITIAL LOAD 
    const { LoadLogging } = cds.entities('bpamon.db') 
    await cds.tx (async ()=>{       
        result =  await SELECT.from(LoadLogging) .where ({         
            loadtype: { '=': "I"}, 
            and: { 
                loadCompletedEntry: { '=': true }
            }
        }).orderBy('intervalEndDateTime desc') 
    }) 

//    console.log(" ALL DATA - fetch the last INITIAL LOAD: ", result)
    if (result.length > 0) {
//        console.log(" ONLY last with latest intervalEndDateTime for INITIAL LOAD: ", result[0])
        const sLastTimestamp = result[0].intervalEndDateTime
        LOG.info("Latest intervalEndDateTime: ", sLastTimestamp)

        const sLastIntervalEndDateTime = sLastTimestamp.substring(0,4) + sLastTimestamp.substring(5,7) + sLastTimestamp.substring(8,10) 
        + sLastTimestamp.substring(11,13) + sLastTimestamp.substring(14,16) + sLastTimestamp.substring(17,19)     
        LOG.info("Latest intervalEndDateTime from Logging table: ", sLastIntervalEndDateTime)

        return sLastIntervalEndDateTime
    } else {
        // No last initial load found, therefore use start date before first Novo Nordisk Global Approval Engine workflow ever created (january 1, 2024)
        const sLastIntervalEndDateTime = "20240101000000"
        LOG.info("Latest intervalEndDateTime: ", sLastIntervalEndDateTime)
        return sLastIntervalEndDateTime
    }
}

// *** MAIN DELTA LOAD METHOD ***
const deltaAndNewWfLoadBPALogData = async (req,bpa_api,bDetailedLog,nIncludeWFlevels,nMaxRetryValue) => {

    // *******************  DELTA LOAD RUN ************************
    const sStartDeltaUpdateDate = "20240101000000" // hardcoded -> will include all WF's since first workflow stored in production feb. 2024
    const sEndDeltaUpdateDate = await calcCurrentDateTime() // DELTA LOAD always runs until current datetime

    LOG.info(">>> STARTING deltaLoadBPALogDataForDateRange " + sStartDeltaUpdateDate + "-" + sEndDeltaUpdateDate)
    await deltaLoadBPALogDataForDateRange(req,bpa_api,sStartDeltaUpdateDate,sEndDeltaUpdateDate,bDetailedLog,nIncludeWFlevels,nMaxRetryValue)

//    await storeWorkflowLoadLogEntry(req,sStartDeltaUpdateDate,sEndDeltaUpdateDate,nNrErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,sWfLevelsIncluded)
    LOG.info(">>> COMPLETED deltaLoadBPALogDataForDateRange >>>")


    // *******************  INITIAL LOAD RUN ************************
    // Calculate start date based on last initial load run. 
    const sCalculatedNewWfStartDateTime = await fetchLastNewWorkflowLoadDateTime()

    const sCalculatedNewWfEndDateTime = await calcCurrentDateTime() // INITIAL LOAD for NEW workflows, always runs until current datetime
//    const sCalculatedNewWfEndDateTime = await calcCurrentDateTimeFormatTimestamp() 

    LOG.info(">>> STARTING initLoadBPALogDataForDateRange " + sCalculatedNewWfStartDateTime + "-" + sCalculatedNewWfEndDateTime)
    const bShowUpdatesInLog = false;
    const oInitLoadResult = await initLoadBPALogDataForDateRange(req,bpa_api,sCalculatedNewWfStartDateTime,sCalculatedNewWfEndDateTime,bDetailedLog,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue);


/*    const nNrErrors = oInitLoadResult.nNrErrors
    const nMaxRetriesPerformed = oInitLoadResult.nMaxRetriesPerformed
    const nExecutionTimeUsed = oInitLoadResult.nExecutionTimeUsed
    const sLogComment = oInitLoadResult.sLogComment
    const sWfLevelsIncluded = oInitLoadResult.sWfLevelsIncluded

    // Storing End of Initial load date in HANA DB log table, so it can be used in next run
    await storeWorkflowLoadLogEntry(req,sCalculatedNewWfStartDateTime,sCalculatedNewWfEndDateTime,"I",nNrErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,sWfLevelsIncluded)
*/  
    LOG.info(">>> COMPLETED initLoadBPALogDataForDateRange >>>")
}


// *** DELTA LOAD w DATE RANGE - FETCH OPEN LIST FROM HANA DB
const deltaLoadBPALogDataForDateRange = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,nMaxRetryValue) => {

    const bTransferToDB = true
    const bRestrictWorkflowLevel = true
//    const nIncludeWFlevels = 3  // level 1 only transfers Main WF, and no children workflows 

    await transferAllOpenMainWfInDBForDateRange(req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,nMaxRetryValue)
}

const transferAllOpenMainWfInDBForDateRange = async (req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,nMaxRetryValue) => {
    LOG.info("************************************************************************************************************************")     
    let nWFHeaderMassTotalCount = 0
    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }

    let sWfLevelText = "" 
    if (bRestrictWorkflowLevel) {  sWfLevelText = "WF Levels included: " + nIncludeWFlevels;    } 
    LOG.info("*** DELTA LOAD WF LOG STARTED - " + " DATE RANGE: " + sStartDate + "-" + sEndDate + " "  + sWfLevelText)
    
    const timestampStart = Date.now()

    let result = await readOpenHanaDbWorkflows(req,sStartDate)  // NOTE: only start date is used as all entries up to current date and time are fetched

    let aWorkflowsToUpdate = []
    for (let i = 0; i < result.length; i++) {
        aWorkflowsToUpdate[i] = result[i].id;        
    }

    const timestampEndHANARead = Date.now()
    LOG.info("*** DELTA - open HANA entries read: " + result.length + " , HANA DB READ TIME: " + (timestampEndHANARead-timestampStart) + " ms")

    // Pass array of WF ID's to new transferWorkflows function
    if (bTransferToDB) {
        // TODO: pass and return nWFHeaderMassTotalCount
        await deltaTransferWorkflowsFromList(req,bpa_api,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,aWorkflowsToUpdate,oApiCallStats)
    }

    const timestampEnd = Date.now()
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors; 
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;

    LOG.info("*** DELTA LOAD COMPLETED - TOTAL TIME: " + (timestampEnd-timestampStart) + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + aWorkflowsToUpdate.length + " - Total WFs: " + nWFHeaderMassTotalCount + " ***")
    LOG.info("*** Nr HTTP call errors: " + nNumberHttpCallErrors + " , max retries performed: " + nMaxRetriesPerformed + " , bTransferToDB: " + bTransferToDB)

    const nExecutionTimeUsed = (timestampEnd-timestampStart)
    const sLogComment = "DELTA LOAD COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + aWorkflowsToUpdate.length + " - Total WFs: " + nWFHeaderMassTotalCount + " ***"
    
    // TODO: this is missing a STARTED LoadLogging entry to determine the sLoadLoggingId
    await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"D",nNumberHttpCallErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,nIncludeWFlevels,"COMPLETED")

}


const readOpenHanaDbWorkflowsDateSorted = async (req,sStartDate) => {
    const aOpenStatus = ["RUNNING","ERRONEOUS","SUSPENDED"]   // open flows that could have a new sudden status change in BPA  
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 

    const sDateTime = sStartDate.substring(0,4) + "-" + sStartDate.substring(4,6) + "-" + sStartDate.substring(6,8) 
        + "T" + sStartDate.substring(8,10) + ":" + sStartDate.substring(10,12) + ":" + sStartDate.substring(12,14) + "000Z"
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        // SOLVED by reading this: https://cap.cloud.sap/docs/node.js/cds-tx#manual-transactions
        result =  await SELECT.from(WFHeaderRawDB).columns('id', 'definitionId','status','startedAt') .where ({         
            status: { in: aOpenStatus}, 
            and: { 
                parentWorkflowId: { '=': null },
                and: { createdInDbAt: { '>=': sDateTime } }
            } 
        }).orderBy('startedAt asc')  
    })

    return result
}


const readOpenHanaDbWorkflows = async (req,sStartDate) => {
    const aOpenStatus = ["RUNNING","ERRONEOUS","SUSPENDED"]
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 

    const sDateTime = sStartDate.substring(0,4) + "-" + sStartDate.substring(4,6) + "-" + sStartDate.substring(6,8) 
        + "T" + sStartDate.substring(8,10) + ":" + sStartDate.substring(10,12) + ":" + sStartDate.substring(12,14) + "000Z"
    //console.log("Selecting all open HANA DB workflow entries from sDateTime: ", sDateTime)
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        // SOLVED by reading this: https://cap.cloud.sap/docs/node.js/cds-tx#manual-transactions
        result =  await SELECT.from(WFHeaderRawDB) .where ({         
            status: { in: aOpenStatus}, 
            and: { 
                parentWorkflowId: { '=': null },
                and: { createdInDbAt: { '>=': sDateTime } }
            }
        }) 
    })

    //console.log("...AFTER SELECT in new TX (DELTA)")
    return result
}

const deltaTransferWorkflowsFromList = async (req,bpa_api,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,aWorkflowsToUpdate,oApiCallStats) => {
    const bLoadRawFromHanaDb = false
    const bComparisonTest = false
    const bOnlyUpdate = true
    let sLoadLoggingId = ""

    for (let i = 0; i < aWorkflowsToUpdate.length; i++) {
        const sMainWorkflowId = aWorkflowsToUpdate[i];
        LOG.info("    DELTA LOAD - ROOT workflow i: " + (i+1) + "/" + aWorkflowsToUpdate.length + " , WF id: " + sMainWorkflowId)
        await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb,false,"","D",sLoadLoggingId,oApiCallStats)
    }
}


// DUMMY TEST -> TROUBLESHOOTING EXECUTION LOG CHECKSUM ISSUE
const testExecutionLogChecksum = async (req,bpa_api,sMainWorkflowId,bDetailedLog) => {
    LOG.info("***** START Transfer of single WF hierarchy with checksum comparison BPA API <-> HANA DB for Main WF: " + sMainWorkflowId + " *****")

    initChecksumCounters()

    const bLoadRawFromHanaDb = false
    const bComparisonTest = true
    const bRestrictWorkflowLevel = true
    const nIncludeWFlevels = 3  // level 1 only transfers Main WF, and no children workflows 
    const bOnlyUpdate = false


    sMainWorkflowId = "3a30c12a-1e08-11ef-aa5e-eeee0a9e00ba"

    await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb)
    const aTestResult = await getChecksumStats()
    LOG.info("************************************** TEST RESULTS ****************************************")
    if (aTestResult.length > 0) {
        LOG.info("* Total checksum tests: " + aTestResult[0] + " , Tests failed: " + aTestResult[1] + " - Main WF: " + sMainWorkflowId)
    }
    LOG.info("********************************************************************************************")
}    

const findRootWorkflowViaSubWorkflow = async (req,sSubWorkflowId) => {
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        // SOLVED by reading this: https://cap.cloud.sap/docs/node.js/cds-tx#manual-transactions
        result =  await SELECT.one.from(WFHeaderRawDB) .where ({ id: { '=': sSubWorkflowId } }) 
    })
    if (typeof result === "undefined") {
        return null
    }    
    return result.rootWorkflowId
}

const readDisruptedBpaRootFlowsforDateRange = async (req,bpa_api,sStartDate,sEndDate,oApiCallStats) => {

    let sNrEntriesPerCall = 1000   
    let sPath = "/workflow/rest/v1/workflow-instances?$top=" + sNrEntriesPerCall + "&definitionId=eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicMain&startedFrom=" + sStartDate + "&startedUpTo=" + sEndDate 

    // We are interested in getting all root workflows, that might suddenly have been cancelled, went on error or suspended, but also those that are resumed from SUSPENDED and thereby RUNNING again. 
    // Only COMPLETED is not relevant as this change would have been passed from the ad-hoc single workflow transfer API, called from the 
    // (But still only for the date range where there is an open WF in HANA DB)
//    let sFullPath = sPath + "&status=RUNNING,CANCELED,ERRONEOUS,SUSPENDED"  

    // Also include COMPLETED workflows, because even though we are transferring WF changes via single WF API triggered by user changes...
    // ... this does not give us the last main flow status change to COMPLETED, because that happens after the user task changes.
    let sFullPath = sPath + "&status=RUNNING,CANCELED,ERRONEOUS,SUSPENDED,COMPLETED"  

    LOG.info("deltaLoadStoppedAndResumedWFs - BPA API call: ",sFullPath);
    let response = null;
    [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPath,oApiCallStats);   

    // If first response has 1000 entries, check and read if there are more
    if (response.length >= sNrEntriesPerCall) {

        const sPathPrefix = "/workflow/rest/v1/workflow-instances?$skip="
        const sPathTop = "&$top="
        const sPathRest = "&definitionId=eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicMain&startedFrom=" + sStartDate + "&startedUpTo=" + sEndDate + "&status=CANCELED,ERRONEOUS,SUSPENDED"
        let responseTemp = null  

        // we can hardcode the loop to 3 iterations as we can max read 4*1000 entries from BPA API, and the first 1000 were read above
        for (let index = 1; index <= 3; index++) { 
            responseTemp = []
            let sCurrentSkip = sNrEntriesPerCall * index
            const sFullPathSkip = sPathPrefix + sCurrentSkip + sPathTop + sNrEntriesPerCall + sPathRest;
//            console.log("i: " + index + " sFullPathSkip: " + sFullPathSkip); 

            [responseTemp,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPathSkip,oApiCallStats);
            if (responseTemp.length === 0) {
                break
            } else { // added to total response
                response = response.concat(responseTemp)
            }
        }
    } 

    return [response,oApiCallStats]
}


const deltaLoadStoppedAndResumedWFs = async (req,bpa_api,nMaxRetryValue) => {

    const timestampStart = Date.now()

    let aWorkflowsToTransfer = []

    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }

    LOG.info("*** deltaLoadStoppedAndResumedWFs - STARTED ***")
    // *** 1. read all open WF in HANA DB into table
    const sStartDate = "20240101000000" // hardcoded -> will include all WF's since first workflow stored in production (feb. 2024)
    let aResultOpenHanaDbFlows = await readOpenHanaDbWorkflowsDateSorted(req,sStartDate)  // NOTE: only start date is used as all entries up to current date and time are fetched
    LOG.info("*** deltaLoadStoppedAndResumedWFs - nr of open/changeable (RUNNING,ERRONEOUS,SUSPENDED) WF's in HANA DB (jan. 2024 until current date): ", aResultOpenHanaDbFlows.length)

    if (aResultOpenHanaDbFlows.length > 0) {

        // *** 2. For each open workflow in HANA DB read the corresponding workflow header from BPA, and compare status
        for (let index = 0; index < aResultOpenHanaDbFlows.length; index++) {
            const entryHanaDb = aResultOpenHanaDbFlows[index];

            // call BPA API
            let sFullPath = "/workflow/rest/v1/workflow-instances/" + entryHanaDb.id         
            let entryBpaApi = null;
            [entryBpaApi,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPath,oApiCallStats); 

            if (entryHanaDb.id === entryBpaApi.id) {
//                    console.log(`  BPA API entry: ${entryBpaApi.id} - ${entryBpaApi.businessKey} - ${entryBpaApi.status} - ${entryBpaApi.startedAt}`)
                if (entryHanaDb.status !== entryBpaApi.status) {
                    LOG.info(`  deltaLoadStoppedAndResumedWFs -> Matching WF id ${entryHanaDb.id} has different status. HANA DB WF: ${entryHanaDb.status}, BPA WF: ${entryBpaApi.status} -> WF will now be updated in HANA DB!`)
                    aWorkflowsToTransfer.push(entryBpaApi)
                } else {
                    const quotient = Math.floor(index/50);
                    const remainder = index % 50;
                    if ((remainder === 0) && (quotient > 0)) {
                        LOG.info("  deltaLoadStoppedAndResumedWFs - " + (quotient*50) + "/" + aResultOpenHanaDbFlows.length + " WF comparisons processed.")
                    }
                }
            } 
        }
    }

    // *** 3. Transfer workflows from internal BPA API data to HANA DB
    for (let index2 = 0; index2 < aWorkflowsToTransfer.length; index2++) {
        const entryWfToTransfer = aWorkflowsToTransfer[index2];
        const sLoadType = "R"   // Resume
        await storeWorkflowHeaderRawAndNormDataInDb(req,entryWfToTransfer,sLoadType)     
    }


    if (aWorkflowsToTransfer.length == 0) LOG.info("deltaLoadStoppedAndResumedWFs - No status differences found between HANA DB and BPA.")

    const timestampEnd = Date.now()
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors; 
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;

    LOG.info("*** deltaLoadStoppedAndResumedWFs - COMPLETED - TOTAL TIME: " + (timestampEnd-timestampStart) + " ms - Main WFs updated with new status: " + aWorkflowsToTransfer.length + " ***")
    LOG.info("*** deltaLoadStoppedAndResumedWFs - Nr HTTP call errors: " + nNumberHttpCallErrors + " , max retries performed: " + nMaxRetriesPerformed)

}

// TODO: handle transfer of LoadLoggingId to this function
const storeWorkflowHeaderRawAndNormDataInDb = async (req,oWorkflowHeader,sLoadType) => {

    const sWorkflowInstanceId = oWorkflowHeader.id
    const sWorkflowStatus = oWorkflowHeader.status
    const sWorkflowDefinitionId = oWorkflowHeader.definitionId
    let sCreatedInDbAt = null; let sUpdatedInDbAt = null;
    const { WFHeaderRawDB, WFHeaderNormDB } = cds.entities('bpamon.db') 

    // ------ WRITE TO RAW HEADER DB TABLE ------ 
    let wrappedJson = {}; let resultUpdate = null; let resultExistsCheck = []; let bEntryAlreadyExists = false
    let wrappedJsonNormalized = {}; 

    // Check if entry already in HANA DB then do UPDATE, otherwise CREATE (but there should always an entry already)    
    resultExistsCheck =  await SELECT.from(WFHeaderRawDB) .where ({ id: sWorkflowInstanceId })
    if (resultExistsCheck.length > 0) bEntryAlreadyExists = true

    // --------------------------------------------------
    if (bEntryAlreadyExists) {  // UPDATE scenario
        sUpdatedInDbAt = req.timestamp  
        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            updatedInDbAt   : sUpdatedInDbAt,
            orgRawResponse  : JSON.stringify(oWorkflowHeader)
        }    
        // evt. check if UPDATE is used at all by logging

        try {
            resultUpdate =  await UPDATE (WFHeaderRawDB,sWorkflowInstanceId) .with(wrappedJson) 
            //LOG.info("UPDATE with WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB: ", resultUpdate)    
        } catch (e) {
//            LOG.error("ERROR at UPDATE WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB - ", e)    

            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPDATE WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB - " + e
            LOG.error(sErrorMessage)
    
            const sRootWorkflowId = "unknown"
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
        }


    } else {  // CREATE scenario
        sCreatedInDbAt = req.timestamp
        sUpdatedInDbAt = null    
        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            parentWorkflowId: null,
            startedAt       : oWorkflowHeader.startedAt,
            createdInDbAt   : sCreatedInDbAt,
            updatedInDbAt   : sUpdatedInDbAt,
            rootWorkflowId  : sWorkflowInstanceId,          
            orgRawResponse: JSON.stringify(oWorkflowHeader)
        }
    
        try {
            resultUpdate = await UPSERT.into (WFHeaderRawDB, [wrappedJson]) 
            //LOG.info("UPSERT with WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB: ", resultUpdate)
        } catch (e) {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPSERT WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB - " + e
            LOG.error(sErrorMessage)
    
            const sRootWorkflowId = "unknown"
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
        }

    }
    // --------------------------------------------------

    // WRITE TO NORM HEADER DB TABLE 
    wrappedJson = {}; resultUpdate = null; resultExistsCheck = []; bEntryAlreadyExists = false
    
    resultExistsCheck =  await SELECT.from(WFHeaderNormDB) .where ({ id: sWorkflowInstanceId })
    if (resultExistsCheck.length > 0) bEntryAlreadyExists = true

    // --------------------------------------------------
    if (bEntryAlreadyExists) {  // UPDATE scenario
        sUpdatedInDbAt = req.timestamp  

        wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : oWorkflowHeader.definitionVersion,
            subject             : oWorkflowHeader.subject,
            status              : sWorkflowStatus,
            businessKey         : oWorkflowHeader.businessKey,
            parentInstanceId    : oWorkflowHeader.parentInstanceId,
            rootInstanceId      : oWorkflowHeader.rootInstanceId,
            applicationScope    : oWorkflowHeader.applicationScope,
            projectId           : oWorkflowHeader.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : oWorkflowHeader.projectVersion, // "1.0.1",
            startedBy           : oWorkflowHeader.startedBy, 
            completedAt         : oWorkflowHeader.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : oWorkflowHeader.startedAt, // "2024-04-15T08:29:29.386Z"
//            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : oWorkflowHeader.environmentId
        }

        //jsonArray.push(wrappedJsonNormalized); 
        //let resultUpdateHeader = await UPSERT.into (WFHeaderNormDB, jsonArray)        

/*        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            updatedInDbAt   : sUpdatedInDbAt,
            orgRawResponse  : JSON.stringify(oWorkflowHeader)
        }    */

        try {    
            resultUpdate =  await UPDATE (WFHeaderNormDB,sWorkflowInstanceId) .with(wrappedJsonNormalized) 
            LOG.info("UPDATE with WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdate)
        } catch (e) {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPDATE with WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB - " + e
            LOG.error(sErrorMessage)
    
            const sRootWorkflowId = "unknown"
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)            
        }

    } else {  // CREATE scenario
        sCreatedInDbAt = req.timestamp
        sUpdatedInDbAt = null    
/*        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            parentWorkflowId: null,
            startedAt       : oWorkflowHeader.startedAt,
            createdInDbAt   : sCreatedInDbAt,
            updatedInDbAt   : sUpdatedInDbAt,
            rootWorkflowId  : sWorkflowInstanceId,          
            orgRawResponse: JSON.stringify(oWorkflowHeader)
        } */

        wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : oWorkflowHeader.definitionVersion,
            subject             : oWorkflowHeader.subject,
            status              : sWorkflowStatus,
            businessKey         : oWorkflowHeader.businessKey,
            parentInstanceId    : oWorkflowHeader.parentInstanceId,
            rootInstanceId      : oWorkflowHeader.rootInstanceId,
            applicationScope    : oWorkflowHeader.applicationScope,
            projectId           : oWorkflowHeader.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : oWorkflowHeader.projectVersion, // "1.0.1",
            startedBy           : oWorkflowHeader.startedBy, 
            completedAt         : oWorkflowHeader.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : oWorkflowHeader.startedAt, // "2024-04-15T08:29:29.386Z"
            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : oWorkflowHeader.environmentId
        }

        try {
            resultUpdate = await UPSERT.into (WFHeaderNormDB, [wrappedJsonNormalized]) 
            LOG.info("UPSERT with WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdate)    
        } catch (e) {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPSERT with WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB - " + e
            LOG.error(sErrorMessage)
    
            const sRootWorkflowId = "unknown"
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)            
        }

    }


// ***** UPDATE
        // Need to map fields individually to control no new fields are suddenly passed from BPA
/*        let wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : response.definitionVersion,
            subject             : response.subject,
            status              : response.status,
            businessKey         : response.businessKey,
            parentInstanceId    : response.parentInstanceId,
            rootInstanceId      : response.rootInstanceId,
            applicationScope    : response.applicationScope,
            projectId           : response.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : response.projectVersion, // "1.0.1",
            startedBy           : response.startedBy, 
            completedAt         : response.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : response.startedAt, // "2024-04-15T08:29:29.386Z"
//            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : response.environmentId
        }

        jsonArray.push(wrappedJsonNormalized); 
        let resultUpdateHeader = await UPSERT.into (WFHeaderNormDB, jsonArray)
        if (bShowUpdatesInLog) { console.log("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdateHeader) }
*/
// ******** CREATE 
        // Need to map fields individually to control no new fields are suddenly passed from BPA
/*        
let wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : response.definitionVersion,
            subject             : response.subject,
            status              : response.status,
            businessKey         : response.businessKey,
            parentInstanceId    : response.parentInstanceId,
            rootInstanceId      : response.rootInstanceId,
            applicationScope    : response.applicationScope,
            projectId           : response.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : response.projectVersion, // "1.0.1",
            startedBy           : response.startedBy, 
            completedAt         : response.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : response.startedAt, // "2024-04-15T08:29:29.386Z"
            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : response.environmentId
        }

        jsonArray.push(wrappedJsonNormalized); 
        let resultCreateHeader = await UPSERT.into (WFHeaderNormDB, jsonArray)
        if (bShowUpdatesInLog) { console.log("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultCreateHeader) }
*/



}


const retrieveRootWorkflowIdFromBpa = async (req,bpa_api,sSubWorkflowId,oApiCallStats) => {
    const sPath = "/workflow/rest/v1/workflow-instances/" + sSubWorkflowId
    let response = null;
    [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);

    if (response) {
        return [response.rootInstanceId,oApiCallStats]
    } else {
//        console.log("retrieveRootWorkflowIdFromBpa - no Root WF id determined")
        return [null,oApiCallStats]
    }
}

const testMaxRetryCallApi  = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue) => {
    LOG.info(" --- testMaxRetryCallApi() Started testMaxRetryCallApi API --- ")

    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }
    await resetLogErrorCounter()

    let response = null;
    let sFullPath = "/workflow/rest/v1/workflow-instances_PROVOKE_ERROR?&definitionId=....";
    [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPath,oApiCallStats);

    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors; 
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;
    LOG.info(" --- testMaxRetryCallApi() ENDED testMaxRetryCallApi API ---  nNumberHttpCallErrors: " + nNumberHttpCallErrors + " - nMaxRetriesPerformed: " + nMaxRetriesPerformed)
}

const testErrorLogInitialLoad = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue) => {
//    const testErrorLog = async (req,bpa_api,sSubWorkflowId,nIncludeWFlevels,bShowUpdatesInLog) => {

    LOG.info(" --- testErrorLogInitialLoad() Started testErrorLog API --- ")

    // --------------------------------------------------------------------------
    // *** 1. Create LOADLOGGING table entry to get LOADLOGGING header id key ***
    // --------------------------------------------------------------------------
    const timestampStart = Date.now()
    let nWFHeaderMassTotalCount = 0; let nWFHeaderCountSingleFlow = 0;
    let sLoadLoggingId = ""

    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }
    await resetLogErrorCounter()

    let response = null; let sFullPath = null;
    [response,sFullPath,oApiCallStats] = await executeBundledBpaApiRead(req,bpa_api,sStartDate,sEndDate,false,oApiCallStats)

    LOG.info("************************************************************************************************************************")     
    let sWfLevelText = ""; let sLoadRawFromHanaDb = "";
    const bTransferToDB = true; const bRestrictWorkflowLevel = false; const bComparisonTest = false; const bLoadRawFromHanaDb = false
    const sLoadType = "I"   // INITIAL LOAD
//    if (bRestrictWorkflowLevel) {  sWfLevelText = "WF Levels included: " + nIncludeWFlevels;    } 
//    if (bLoadRawFromHanaDb) { sLoadRawFromHanaDb = "- LOADING FROM HANA DB RAW DATA " } 

    const sStartLogComment = "ERROR TEST - INITIAL LOAD STARTED - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - " + sWfLevelText + " ***"
    sLoadLoggingId = await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"I",0,0,0,sStartLogComment,nIncludeWFlevels,"STARTED",sLoadLoggingId)

    LOG.info("*** ERROR TEST - INITIAL LOAD WF LOG STARTED " + sLoadRawFromHanaDb + "- nr of ROOT/MAIN WF's: " + response.length + " - " + sWfLevelText)
    LOG.info("*** Initial load with main call, for header info retrieval only: ", sFullPath)

    // loop through all found main workflows and transfer everything for each
    if (bTransferToDB) {
        const bOnlyUpdate = false
        let i = 0;
        while (response[i]) {
            let sMainWorkflowId = response[i].id
            let sLogPrefix = "  Initial load END   for ROOT workflow i: " + (i+1) + "/" + response.length
            LOG.info("  Initial load START for ROOT workflow i: " + (i+1) + "/" + response.length + " , ROOT WF: " + sMainWorkflowId + " - subject: '" + response[i].subject + "'" + " - " + response[i].status);
            [nWFHeaderCountSingleFlow,oApiCallStats] = await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,response[i].status,bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,sLoadType,sLoadLoggingId,oApiCallStats);
            nWFHeaderMassTotalCount = nWFHeaderMassTotalCount + nWFHeaderCountSingleFlow;
            i++

            // --------------------------------------------------------------------------
            // *** 2. Trigger two errors ***
            // --------------------------------------------------------------------------

            if (i === 1) {
                try {
                    const result = await UPDATE (TSHeaderNormDB).where({ 
                        rootWorkflowInstanceId: sMainWorkflowId,    // sRootWorkflowId,
                        and: { status: "COMPLETED" } 
                    }).with({ taskResultThisWillCreateAnError: 1 })
                } catch (e) {
                    const sErrorMessage = "ERROR 1 forced in INITIAL LOAD at UPDATE TSHeaderNormDB for COMPLETED tasks - (part of error log test) - " + e
                    LOG.error(sErrorMessage)
                    await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sMainWorkflowId,"unknown","I")
                }    
    
                LOG.info(" --- testErrorLogInitialLoad() Execution continues after first error --- ")
    
                try {
                    const result = await UPDATE (TSHeaderNormDB).where({ 
                        rootWorkflowInstanceId: sSubWorkflowId,    // sRootWorkflowId,
                        and: { status: "COMPLETED" } 
                    }).with({ taskResultThisWillCreateAnError: 1 })
                } catch (e) {
                    const sErrorMessage = "ERROR 2 forced at UPDATE TSHeaderNormDB for COMPLETED tasks - (part of error log test) - " + e
                    LOG.error(sErrorMessage)
                    await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sMainWorkflowId,"unknown","I")
                }    
    
                LOG.info(" --- testErrorLogInitialLoad() Execution continues after second error --- ")    
            }
        }
    }

    const timestampEnd = Date.now()
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors;
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;
    const nExecutionTimeUsed = (timestampEnd-timestampStart);

    LOG.info("*** ERROR TEST - INITIAL LOAD WF LOG COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - Total WFs: " + nWFHeaderMassTotalCount  + " - " + sWfLevelText + " ***")


    // --------------------------------------------------------------------------
    // *** 3. Write Load end statement in LOADLOGGING table  ***
    // --------------------------------------------------------------------------
    // Storing End of Initial load date in HANA DB log table, so it can be used in next run
//    const sLogComment = "INITIAL LOAD COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - Total WFs: " + nWFHeaderMassTotalCount  + " - " + sWfLevelText + " ***"
//    const sLogComment = "ERROR TEST - INITIAL LOAD COMPLETED - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length 
//    await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"I",0,0,0,sLogComment,nIncludeWFlevels,"COMPLETED",sLoadLoggingId)

    // Storing End of Initial load date in HANA DB log table, so it can be used in next run
    const sLogComment = "ERROR TEST - INITIAL LOAD COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - Total WFs: " + nWFHeaderMassTotalCount  + " - " + sWfLevelText + " ***"
    await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"I",nNumberHttpCallErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,nIncludeWFlevels,"COMPLETED",sLoadLoggingId)

}

const testErrorLogDeltaLoad = async (req,bpa_api,sSubWorkflowId,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue) => {

    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }
    await resetLogErrorCounter()
    const timestampStart = Date.now()

    let bOnlyUpdate = false
    // find root workflow id for arbitrary sub workflow by reading HANA DB
    let sMainWorkflowId = await findRootWorkflowViaSubWorkflow(req,sSubWorkflowId)
    // if WF does not exist in HANA DB, try via BPA API
    if (sMainWorkflowId === null) {
        LOG.info("deltaLoadSingleWorkflow - Input workflow id " + sSubWorkflowId + " could not be found in HANA DB. retrieving root WF id via BPA API.");
        [sMainWorkflowId,oApiCallStats] = await retrieveRootWorkflowIdFromBpa(req,bpa_api,sSubWorkflowId,oApiCallStats);
        if (!sMainWorkflowId) {
            LOG.info("deltaLoadSingleWorkflow - Root WF id is not found in BPA for input WF id: " + sSubWorkflowId + ", cannot transfer workflow logs!");
            return 0
        } else {
            LOG.info("deltaLoadSingleWorkflow - Root WF id: " + sMainWorkflowId + " determined via BPA API for input WF id: " + sSubWorkflowId + " , transferring complete WF hierarchy")
        }
    } else {
        LOG.info("deltaLoadSingleWorkflow - Root WF id: " + sMainWorkflowId + " determined in HANA DB for input WF id: " + sSubWorkflowId + " , transferring complete WF hierarchy")
    }
    // execute transfer BPA log 
    const bLoadRawFromHanaDb = false
    const bComparisonTest = false
    const bRestrictWorkflowLevel = true
    const bDetailedLog = false
    const sLogPrefix = "deltaLoadSingleWorkflow"
    const sLoadType = "D"   // DELTA LOAD
    const sLoadLoggingId = "";
    let nWFHeaderCountSingleFlow = null;

    [nWFHeaderCountSingleFlow,oApiCallStats] = await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,sLoadType,sLoadLoggingId,oApiCallStats);

        // --------------------------------------------------------------------------
        // *** Trigger 1 error ***
        // --------------------------------------------------------------------------

        try {
            const result = await UPDATE (TSHeaderNormDB).where({ 
                rootWorkflowInstanceId: sMainWorkflowId,    // sRootWorkflowId,
                and: { status: "COMPLETED" } 
            }).with({ taskResultThisWillCreateAnError: 1 })
        } catch (e) {
            const sErrorMessage = "ERROR forced ind DELTA LOAD at UPDATE TSHeaderNormDB for COMPLETED tasks - (part of error log test) - " + e
            LOG.error(sErrorMessage)
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sMainWorkflowId,"unknown","D")
        }    

        LOG.info(" --- testErrorLogDeltaLoad() Execution continues after first error --- ")

    
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors;
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;
    const timestampEnd  = Date.now()
    LOG.info("* deltaLoadSingleWorkflow finished! Root WF " + sMainWorkflowId + " hier. transferred. Input WF: " + sSubWorkflowId + " - HTTP errors: " + nNumberHttpCallErrors + " , max retried: " + nMaxRetriesPerformed)

    return 0
}

// To be used for delta load single workflow hierarchy when changes occur in BPA flow
const deltaLoadSingleWorkflow = async (req,bpa_api,sSubWorkflowId,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue) => {

    await resetLogErrorCounter()
    // Initialize new error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }

    const timestampStart = Date.now()

    let bOnlyUpdate = false
    // find root workflow id for arbitrary sub workflow by reading HANA DB
    let sMainWorkflowId = await findRootWorkflowViaSubWorkflow(req,sSubWorkflowId)
    // if WF does not exist in HANA DB, find the workflow via the BPA API
    if (sMainWorkflowId === null) {
        LOG.info("deltaLoadSingleWorkflow - Input workflow id " + sSubWorkflowId + " could not be found in HANA DB. retrieving root WF id via BPA API.");
        [sMainWorkflowId,oApiCallStats] = await retrieveRootWorkflowIdFromBpa(req,bpa_api,sSubWorkflowId,oApiCallStats);
        if (!sMainWorkflowId) {
            LOG.info("deltaLoadSingleWorkflow - Root WF id is not found in BPA for input WF id: " + sSubWorkflowId + ", cannot transfer workflow logs!");
            return 0;
        } else {
            LOG.info("deltaLoadSingleWorkflow - Root WF id: " + sMainWorkflowId + " determined via BPA API for input WF id: " + sSubWorkflowId + " , transferring complete WF hierarchy")
        }
    } else {
        LOG.info("deltaLoadSingleWorkflow - Root WF id: " + sMainWorkflowId + " determined in HANA DB for input WF id: " + sSubWorkflowId + " , transferring complete WF hierarchy")
    }

    // execute transfer BPA log 
    const bLoadRawFromHanaDb = false
    const bComparisonTest = false
    const bRestrictWorkflowLevel = true
    const bDetailedLog = false
    const sLogPrefix = "deltaLoadSingleWorkflow"
    const sLoadType = "D"   // DELTA LOAD
    const sLoadLoggingId = ""
    let nWFHeaderCountSingleFlow = "";
    [nWFHeaderCountSingleFlow,oApiCallStats] = await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,sLoadType,sLoadLoggingId,oApiCallStats);

    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors;
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;

    const timestampEnd  = Date.now()
    LOG.info("* deltaLoadSingleWorkflow finished! Root WF " + sMainWorkflowId + " hier. transferred. Input WF: " + sSubWorkflowId + " - HTTP errors: " + nNumberHttpCallErrors + " , max retried: " + nMaxRetriesPerformed)

    return 0
}


// *** INITIAL LOAD w DATE RANGE - INCLUDES ALL STATUS's
const initLoadBPALogDataSingleMainWorkflowTest = async (req,bpa_api,sMainWorkflowId,bDetailedLog,nIncludeWFlevels,nMaxRetryValue) => {
    LOG.info("***** TEST START with checksum comparison BPA API <-> HANA DB for Main WF: " + sMainWorkflowId + " *****")

    initChecksumCounters()

    await resetLogErrorCounter()
    // Initialize new error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }

    const bLoadRawFromHanaDb = false
    const bComparisonTest = true
    const bRestrictWorkflowLevel = true
//    const nIncludeWFlevels = 3  // level 1 only transfers Main WF, and no children workflows 
    const bOnlyUpdate = false
    const bShowUpdatesInLog = false
    const sLogPrefix = "SINGLE INITIAL LOAD WORKFLOW"
    const sLoadLoggingId = ""

//    await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb)
    await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,"",bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,"I",sLoadLoggingId,oApiCallStats)

    const aTestResult = await getChecksumStats()
    LOG.info("************************************** TEST RESULTS ****************************************")
    if (aTestResult.length > 0) {
        LOG.info("* Total checksum tests: " + aTestResult[0] + " , Tests failed: " + aTestResult[1] + " - Main WF: " + sMainWorkflowId)
    }
    LOG.info("********************************************************************************************")
}

// *** INITIAL LOAD RAW DATA FROM HANA DB into NORM TABLES
const initLoadRawLogsFromHanaDbToNormForDateRange = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,nMaxRetryValue) => {

    const bLoadRawFromHanaDb = true // Note this flag controls we are reading from HANA DB instead of reading from BPA API
    const bComparisonTest = false
    const bExcludeCompletedCancelled = false
    const bTransferToDB = true
    const bRestrictWorkflowLevel = true
    const bShowUpdatesInLog = false
    await transferMainWorkflowsForDateRange(req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bComparisonTest,bLoadRawFromHanaDb,bShowUpdatesInLog,nMaxRetryValue)

    //const oInitLoadResult = { nNrErrors: 0, nMaxRetriesPerformed: 0, nExecutionTimeUsed: 0, sLogComment: "Initial LOAD Test comment...", sWfLevelsIncluded: nIncludeWFlevels }
    //return oInitLoadResult
    return 0
}


const initLoadBPALogDataForDateRange = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue) => {

    const bLoadRawFromHanaDb = false
    const bComparisonTest = false
    const bExcludeCompletedCancelled = false
    const bTransferToDB = true
    const bRestrictWorkflowLevel = true
    await transferMainWorkflowsForDateRange(req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bComparisonTest,bLoadRawFromHanaDb,bShowUpdatesInLog,nMaxRetryValue)

    //const oInitLoadResult = { nNrErrors: 0, nMaxRetriesPerformed: 0, nExecutionTimeUsed: 0, sLogComment: "Initial LOAD Test comment...", sWfLevelsIncluded: nIncludeWFlevels }
    //return oInitLoadResult
    return 0
}

const initLoadBPALogDataForDateRangeWithTest = async (req,bpa_api,sStartDate,sEndDate,bDetailedLog) => {

    initChecksumCounters()
    
    const bLoadRawFromHanaDb = false
    const bComparisonTest = true
    const bExcludeCompletedCancelled = false
    const bTransferToDB = true
    const bRestrictWorkflowLevel = true
    const nIncludeWFlevels = 3  // level 1 only transfers Main WF, and no children workflows 
    await transferMainWorkflowsForDateRange(req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bComparisonTest,bLoadRawFromHanaDb)
}

// Support more than 1000 WF reads from BPA API by calling API up to 4 times (can read 1000 entries each call) using top and skip
const executeBundledBpaApiRead = async (req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,oApiCallStats) => {

    let sNrEntriesPerCall = 1000  

    // Prep first call 1000 entries
    let sPath = "/workflow/rest/v1/workflow-instances?$top=" + sNrEntriesPerCall + "&definitionId=eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicMain&startedFrom=" + sStartDate + "&startedUpTo=" + sEndDate 
    let sStatusPath = ""
    if (bExcludeCompletedCancelled) { sStatusPath = "&status=RUNNING,ERRONEOUS,SUSPENDED" } 
    else                            { sStatusPath = "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED" }
    let sFullPath = sPath + sStatusPath    

    // first call
    let response = null;
    [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPath,oApiCallStats)   
//    console.log("FIRST CALL response length: ",response.length)

    // If first response has 1000 entries, check and read if there are more
    if (response.length >= sNrEntriesPerCall) {

        const sPathPrefix = "/workflow/rest/v1/workflow-instances?$skip="
        const sPathTop = "&$top="
        const sPathRest = "&definitionId=eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicMain&startedFrom=" + sStartDate + "&startedUpTo=" + sEndDate + sStatusPath
        let responseTemp = null  

        // we can hardcode the loop to 3 iterations as we can max read 4*1000 entries from BPA API, and the first 1000 were read above
        for (let index = 1; index <= 3; index++) { 
            responseTemp = []
            let sCurrentSkip = sNrEntriesPerCall * index
            const sFullPathSkip = sPathPrefix + sCurrentSkip + sPathTop + sNrEntriesPerCall + sPathRest;

            [responseTemp,oApiCallStats] = await callGetBpaApi(req,bpa_api,sFullPathSkip,oApiCallStats)   
            //LOG.info("i: " + index + " responseTemp.length: ", responseTemp.length)            
            if (responseTemp.length === 0) {
                //LOG.info("responseTemp is empty - exiting loop")
                break
            } else { // added to total response
                response = response.concat(responseTemp)
            }
        }
    } 

    // Assure oldest main flows are loaded first. As the response array already is sorted descending on startedAt field, we can just use reverse function
    response.reverse()

    return [response, sFullPath, oApiCallStats]
}

const transferMainWorkflowsForDateRange = async (req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bComparisonTest,bLoadRawFromHanaDb,bShowUpdatesInLog,nMaxRetryValue) => {
    const timestampStart = Date.now()

    let sLoadLoggingId = "";
    let nWFHeaderMassTotalCount = 0; let nWFHeaderCountSingleFlow = 0;

    // Initialize new error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }
    await resetLogErrorCounter()

    // Support more than 1000 WF reads from BPA API by calling API up to 4 times using top and skip
    let response = null; let sFullPath = null;
    [response,sFullPath,oApiCallStats] = await executeBundledBpaApiRead(req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,oApiCallStats)

    LOG.info("************************************************************************************************************************")     
    let sWfLevelText = ""; let sLoadRawFromHanaDb = "";
    if (bRestrictWorkflowLevel) {  sWfLevelText = "WF Levels included: " + nIncludeWFlevels;    } 
    if (bLoadRawFromHanaDb) { sLoadRawFromHanaDb = "- LOADING FROM HANA DB RAW DATA " } 

    const sStartLogComment = "INITIAL LOAD STARTED - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - " + sWfLevelText + " ***"
    sLoadLoggingId = await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"I",0,0,0,sStartLogComment,nIncludeWFlevels,"STARTED")

    LOG.info("*** INITIAL LOAD WF LOG STARTED " + sLoadRawFromHanaDb + "- nr of ROOT/MAIN WF's: " + response.length + " - " + sWfLevelText)
    LOG.info("*** Initial load with main call, for header info retrieval only: ", sFullPath)

    // loop through all found main workflows and transfer everything for each
    if (bTransferToDB) {
        const bOnlyUpdate = false
        let i = 0;
        while (response[i]) {
            let sMainWorkflowId = response[i].id
            let sLogPrefix = "  Initial load END   for ROOT workflow i: " + (i+1) + "/" + response.length
            LOG.info("  Initial load START for ROOT workflow i: " + (i+1) + "/" + response.length + " , ROOT WF: " + sMainWorkflowId + " - subject: '" + response[i].subject + "'" + " - " + response[i].status);
//            await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,response[i].status,bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,"I",sLoadLoggingId)
            [nWFHeaderCountSingleFlow,oApiCallStats] = await transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,response[i].status,bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,"I",sLoadLoggingId,oApiCallStats);
            nWFHeaderMassTotalCount = nWFHeaderMassTotalCount + nWFHeaderCountSingleFlow
            i++
        }
    }

    const timestampEnd = Date.now()
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors; const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;
    const nExecutionTimeUsed = (timestampEnd-timestampStart)

    LOG.info("*** INITIAL LOAD WF LOG COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - Total WFs: " + nWFHeaderMassTotalCount  + " - " + sWfLevelText + " ***")
    LOG.info("*** Nr HTTP call errors: " + nNumberHttpCallErrors + " , max retries performed: " + nMaxRetriesPerformed + " , excludeCompletedCancelled: " + bExcludeCompletedCancelled + " , bTransferToDB: " + bTransferToDB)
    LOG.info("*** Initial main call was, for header info retrieval: ", sFullPath)
    
    // Storing End of Initial load date in HANA DB log table, so it can be used in next run
    const sLogComment = "INITIAL LOAD COMPLETED - TOTAL TIME: " + nExecutionTimeUsed + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + response.length + " - Total WFs: " + nWFHeaderMassTotalCount  + " - " + sWfLevelText + " ***"
    sLoadLoggingId = await storeWorkflowLoadLogEntry(req,sStartDate,sEndDate,"I",nNumberHttpCallErrors,nMaxRetriesPerformed,nExecutionTimeUsed,sLogComment,nIncludeWFlevels,"COMPLETED",sLoadLoggingId)
}

const transferWorkflowInstanceAllArtifacts = async (req,bpa_api,sWorkflowInstanceId,bDetailedLog,bRestrictWFLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,sRootStatus,bLoadRawFromHanaDb,bShowUpdatesInLog,sLogPrefix,sLoadType,sLoadLoggingId,oApiCallStats) => {
    // Traverse one complete flow including all children for one WF instance main flow id sWorkflowInstanceId
    const timestampStart = Date.now()

    let nWFHeaderCount = 0
    let nTaskCount = 0
    let nWFExecutionLogCount = 0
    let aTaskCommentsListSubmitToApproval = []; let aTaskCommentsListType1 = []; let aTaskCommentsListType2 = []; let aTaskCommentsListType3 = []; 
    let oTaskCommentsPerType = {
        aTaskCommentsListSubmitToApproval : [],
        aTaskCommentsListType1 : [],
        aTaskCommentsListType2 : [],
        aTaskCommentsListType3 : []
    }

    let aFinalTaskCommentsList = []
    let nHighestContextTypeNr = 0;
    let sWorkflowDefinitionId = "";

    // *** Transfer all WF related for Main WF instance ***
    let nNumSpaces = 0
    let stringWithSpaces = ""
    let sRootWorkflowId = sWorkflowInstanceId // Main workflow id = root

    let nCurrentWorkflowLevel = 1;   // in this method we are on root workflow level, which is WF level 1 in the hierarchy
    [sWorkflowDefinitionId,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats] = await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,stringWithSpaces,bOnlyUpdate,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats); // WF Attributes are also in this method
//    [aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,oApiCallStats] = await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sWorkflowInstanceId,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,sWorkflowDefinitionId,bShowUpdatesInLog,sLoadType,aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,sLoadLoggingId,oApiCallStats);
    [oTaskCommentsPerType,oApiCallStats] = await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sWorkflowInstanceId,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,sWorkflowDefinitionId,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,oApiCallStats);
    [nWFExecutionLogCount,oApiCallStats] = await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,sWorkflowInstanceId,bDetailedLog,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,sLoadLoggingId,nWFExecutionLogCount,oApiCallStats);

    // *** Transfer all Tasks related for Main WF instance ***
//    [aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,nTaskCount,oApiCallStats] = await transferTasksForWorklowInstance(req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,bDetailedLog,nNumSpaces,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,sLoadLoggingId,nTaskCount,oApiCallStats);
    [oTaskCommentsPerType,nTaskCount,oApiCallStats] = await transferTasksForWorklowInstance(req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,bDetailedLog,nNumSpaces,bComparisonTest,nCurrentWorkflowLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,nTaskCount,oApiCallStats);

    // *** Find sub WF's and for each WF transfer: Header, Context,Attributes,Execution logs, Tasks
    let nTotalWFLevelsToInclude = nIncludeWFlevels;    // Total nr levels is default 3
    let nTechIncludeWFlevels = nIncludeWFlevels - 1;   // For countdown in level logic its set to 2, as we allow 2 more levels to be included 
//    [aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats] = await recursiveFindAndTransferWFChildren(req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,nNumSpaces,bDetailedLog,bRestrictWFLevel,nTechIncludeWFlevels,bOnlyUpdate,bComparisonTest,nTotalWFLevelsToInclude,bLoadRawFromHanaDb,bShowUpdatesInLog,sWorkflowDefinitionId,sLoadType,aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,nHighestContextTypeNr,sLoadLoggingId,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats);
    [oTaskCommentsPerType,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats] = await recursiveFindAndTransferWFChildren(req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,nNumSpaces,bDetailedLog,bRestrictWFLevel,nTechIncludeWFlevels,bOnlyUpdate,bComparisonTest,nTotalWFLevelsToInclude,bLoadRawFromHanaDb,bShowUpdatesInLog,sWorkflowDefinitionId,sLoadType,oTaskCommentsPerType,nHighestContextTypeNr,sLoadLoggingId,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats);

    // *** Update all task status -> approved/rejected based on Normalized data in DB
    await updateTasksResultStatus(sRootWorkflowId,sLoadType,sLoadLoggingId);

    // *** UPDATE TASK comments from WF contexts using only HANA DB
//    [aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,aFinalTaskCommentsList,nHighestContextTypeNr] = await setTaskCommentListToUseBasedOnHighestContextType(aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3,aFinalTaskCommentsList,nHighestContextTypeNr);
    [oTaskCommentsPerType,aFinalTaskCommentsList,nHighestContextTypeNr] = await setTaskCommentListToUseBasedOnHighestContextType(oTaskCommentsPerType,aFinalTaskCommentsList,nHighestContextTypeNr);
    aFinalTaskCommentsList = await removeSystemCommentEntries(aFinalTaskCommentsList);    
    await updateTaskComments(req,bpa_api,sRootWorkflowId,aFinalTaskCommentsList,sLoadLoggingId,bShowUpdatesInLog,sLoadType);

    const timestampEnd = Date.now()
    let sDisplayRootStatus = "" 
    if ((typeof sRootStatus === "undefined") || (sRootStatus === "")) { sDisplayRootStatus = "" } else { sDisplayRootStatus = ", ROOT status: " + sRootStatus }

    if (typeof sLogPrefix === "undefined") { sLogPrefix = "" }
    LOG.info(sLogPrefix + " -> TIME USED: " + (timestampEnd-timestampStart) + " ms - WF's stored: " + nWFHeaderCount + " for ROOT WF: " + sWorkflowInstanceId + sDisplayRootStatus + ", Tasks: " + nTaskCount + ", Exe.Logs: ", nWFExecutionLogCount)

    return [nWFHeaderCount,oApiCallStats]
}

const recursiveFindAndTransferWFChildren = async (req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,numOfSpaces,bDetailedLog,bRestrictWFLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,nTotalWFLevelsToInclude,bLoadRawFromHanaDb,bShowUpdatesInLog,sInWorkflowDefinitionId,sLoadType,oTaskCommentsPerType,nHighestContextTypeNr,sLoadLoggingId,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats) => {
    let stringWithSpaces = ' '.repeat(numOfSpaces*4);
    numOfSpaces++

    //LOG.info(" ")
    //LOG.info("NEW recursive function instance - nIncludeWFLevels: " + nIncludeWFlevels + " , for WF: " + sWorkflowInstanceId + " - " + sInWorkflowDefinitionId)
    if ((bRestrictWFLevel) && (nIncludeWFlevels <= 0)) {
        //let stringWithSpacesV2 = ' '.repeat(numOfSpaces*2);
        if (bDetailedLog) { LOG.info("  * WF LIMIT REACHED! SKIPPING childs for: " + sWorkflowInstanceId + " " + sInWorkflowDefinitionId) }
        //LOG.info("  * WF LIMIT REACHED! SKIPPING childs for:" + sWorkflowInstanceId + " " + sInWorkflowDefinitionId) 
        return [oTaskCommentsPerType,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats];
    }
    
    // for processing the WF level goes from a high number to low, for log display it makes sense to reverse it
    //nCurrentWFLevel = (nTotalWFLevelsToInclude - nIncludeWFlevels) + 1
    let nLocalWFLevel = (nTotalWFLevelsToInclude - nIncludeWFlevels) + 1;

    let sPath = "/workflow/rest/v1/workflow-instances?parentInstanceId=" + sWorkflowInstanceId + "&status=RUNNING,COMPLETED,CANCELED,ERRONEOUS,SUSPENDED";
    let childrenResponse = null;
    [childrenResponse,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);

    if (Object.keys(childrenResponse).length === 0) {  // end condition, something like no children left
//        console.log(stringWithSpaces + "Current WF: " + sWorkflowInstanceId + " , '" +  "' -> NO MORE CHILDREN FOUND")  // mainFlowResponse.subject +
        return [oTaskCommentsPerType,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats];
    } 
//    console.log(stringWithSpaces + "    Current WF: " + sWorkflowInstanceId + " , '" + "' - " + " - " + childrenResponse.length + " children were found: ")  // , childrenResponse) ... mainFlowResponse.status +  mainFlowResponse.subject +
    stringWithSpaces = stringWithSpaces + "  "

    // Loop over found children
    let i = 0;
    nIncludeWFlevels = nIncludeWFlevels - 1   // DAK 20250203: taken out of loop below as it should not be decreased for each child pass in loop
    while (childrenResponse[i]) {
        let sWorkflowDefinitionId = ""
        let sChildWorkflowId = childrenResponse[i].id
        if (bDetailedLog) { process.stdout.write(stringWithSpaces + "LOOP i: " + i + " , childWF id: " + sChildWorkflowId + " - subject: '" + childrenResponse[i].subject + "'") };

        // *** Transfer all WF related for WF instance ***
//        let response =  await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sChildWorkflowId,sRootWorkflowId,stringWithSpaces,bOnlyUpdate,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb)
//        let sWorkflowDefinitionId = await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sChildWorkflowId,sRootWorkflowId,stringWithSpaces,bOnlyUpdate,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog);
        [sWorkflowDefinitionId,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats] = await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sChildWorkflowId,sRootWorkflowId,stringWithSpaces,bOnlyUpdate,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats);

        //        response =      await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sChildWorkflowId,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,sWorkflowDefinitionId,bShowUpdatesInLog,sLoadType)
        [oTaskCommentsPerType,oApiCallStats] = await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sChildWorkflowId,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,sWorkflowDefinitionId,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,oApiCallStats);
        [nWFExecutionLogCount,oApiCallStats] = await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,sChildWorkflowId,bDetailedLog,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,sLoadLoggingId,nWFExecutionLogCount,oApiCallStats);

        // *** Transfer all Task related for WF instance ***
//        await transferTasksForWorklowInstance(req,bpa_api,sChildWorkflowId,sRootWorkflowId,bDetailedLog,numOfSpaces,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType);
        [oTaskCommentsPerType,nTaskCount,oApiCallStats] = await transferTasksForWorklowInstance(req,bpa_api,sChildWorkflowId,sRootWorkflowId,bDetailedLog,numOfSpaces,bComparisonTest,nLocalWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,nTaskCount,oApiCallStats);

//        nIncludeWFlevels = nIncludeWFlevels - 1  // REMOVED - DAK 20250203: taken out of loop as it should not be decreased for each child pass in loop
//        console.log(stringWithSpaces + "in loop index " + i + " - nIncludeWFlevels: " + nIncludeWFlevels + " - parent: " + sWorkflowInstanceId + " - child: " + sWorkflowDefinitionId)
//        await recursiveFindAndTransferWFChildren(req,bpa_api,childrenResponse[i].id,sRootWorkflowId,numOfSpaces,bDetailedLog,bRestrictWFLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,nTotalWFLevelsToInclude,bLoadRawFromHanaDb,bShowUpdatesInLog,sWorkflowDefinitionId,sLoadType)
        [oTaskCommentsPerType,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats] = await recursiveFindAndTransferWFChildren(req,bpa_api,childrenResponse[i].id,sRootWorkflowId,numOfSpaces,bDetailedLog,bRestrictWFLevel,nIncludeWFlevels,bOnlyUpdate,bComparisonTest,nTotalWFLevelsToInclude,bLoadRawFromHanaDb,bShowUpdatesInLog,sWorkflowDefinitionId,sLoadType,oTaskCommentsPerType,nHighestContextTypeNr,sLoadLoggingId,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats);
        i++
    }

    return [oTaskCommentsPerType,nHighestContextTypeNr,nWFHeaderCount,nWFExecutionLogCount,nTaskCount,oApiCallStats]
}

const updateTasksResultStatus = async (sRootWorkflowId,sLoadType,sLoadLoggingId) => {
    const [ bWorkflowApproved , bWorkflowRejected ] = await determineApproveReject(sRootWorkflowId)
    await updateTasksBasedOnApprovalStatus(sRootWorkflowId,bWorkflowApproved,bWorkflowRejected,sLoadType,sLoadLoggingId)
}

const updateTasksBasedOnApprovalStatus = async (sRootWorkflowId,bWorkflowApproved,bWorkflowRejected,sLoadType,sLoadLoggingId) => {

    const { TSHeaderNormDB } = cds.entities('bpamon.db') 

    // UPDATE ONLY COMPLETED/CANCELED TASKS (as uncompleted tasks are still undecided by the user)

    // We need to set all previous COMPLETED tasks to approved anyway, so start by setting all completed tasks to "approved"
    //    if (bWorkflowApproved) {

    // **** Added TRY catch - BEGIN: DAK20250204
    try {
        const result = await UPDATE (TSHeaderNormDB).where({ 
            rootWorkflowInstanceId: sRootWorkflowId,
            and: { status: "COMPLETED" } 
        }).with({ taskResult: 1 })
    } catch (e) {
        const sErrorMessage = "ERROR at UPDATE TSHeaderNormDB for COMPLETED tasks in updateTasksBasedOnApprovalStatus - " + e
        LOG.error(sErrorMessage)

        const sWorkflowInstanceId = "unknown"
        await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
    }
    // **** Added TRY catch - END: DAK20250204

    //    }

    // if WF rejected -> Last task was rejected, all before that were approved, otherwise rejection would have happened earlier
    //   NOTE: This is with the assumption that tasks are processed in sequence !!!
    if (bWorkflowRejected) {
        // fetch latest task, and set it to rejected (code 2)
        const oLatestTask =  await SELECT.one.from(TSHeaderNormDB) .where ({         
            status: "COMPLETED",
            and: { 
                rootWorkflowInstanceId: { '=': sRootWorkflowId }
            }
        }).orderBy('completedAt desc')   

        // **** Added TRY catch - BEGIN: DAK20250204
        try {  
            if (typeof oLatestTask.id !== "undefined") {
                let result = await UPDATE (TSHeaderNormDB,oLatestTask.id).with({ taskResult: 2 })
            }      
        } catch (e) {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPDATE TSHeaderNormDB for rejected task in updateTasksBasedOnApprovalStatus - task ID: " + oLatestTask.id + " - " + e
            LOG.error(sErrorMessage)
    
            const sWorkflowInstanceId = "unknown"
            await storeErrorLoadLogEntry(req,LoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
        }        
        // **** Added TRY catch - END: DAK20250204

    }
}

const determineApproveReject = async (sRootWorkflowId) => {

    let bWorkflowApproved = false; let bWorkflowRejected = false;
    let result = null; 
    
    const { WFHeaderNormDB } = cds.entities('bpamon.db') 
    await cds.tx (async ()=>{       
        result =  await SELECT.from(WFHeaderNormDB) .where ({       
    definitionId: { '=': "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitApprovalToSAPERP"}, 
            and: { 
                rootInstanceId: { '=': sRootWorkflowId }
            }
        })  
    }) 
    if (result.length > 0) {
        bWorkflowApproved = true
    }

    result = null
    await cds.tx (async ()=>{       
        result =  await SELECT.from(WFHeaderNormDB) .where ({            
                definitionId: { '=': "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitRejectionToSAPERP"}, 
            and: { 
                rootInstanceId: { '=': sRootWorkflowId }
            }
        })  
    }) 

    if (result.length > 0) {
        bWorkflowRejected = true
    }

    return [ bWorkflowApproved , bWorkflowRejected ]
}

const transferTasksForWorklowInstance = async (req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,bDetailedLog,numOfSpaces,bComparisonTest,nCurrentWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,nTaskCount,oApiCallStats) => {

    let responseTasks = null
    if (bLoadRawFromHanaDb) {
        responseTasks = await loadAllTaskHeaderHANADBJsonData(req,bpa_api,sWorkflowInstanceId) //  (....,sTaskInstanceId)
//        if (responseTasks.length !== 0) console.log("READ FROM RAW DB - responseTasks: ", responseTasks)
    } else {
        let sPath = "/workflow/rest/v1/task-instances?workflowInstanceId="+sWorkflowInstanceId;
        [responseTasks,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);
    }
    if (Object.keys(responseTasks).length === 0) {  // end condition, No tasks found
        return [oTaskCommentsPerType,nTaskCount,oApiCallStats]
    } 
  
    // ------ WRITE TO DB ------ 
    const { TSHeaderRawDB, TSContextRawDB, TSAttributesRawDB, TSHeaderNormDB, TSContextNormDB } = cds.entities('bpamon.db') 

    let i = 0;
    while (responseTasks[i]) {
//        if (bDetailedLog === true) { console.log(" task header response: ", responseTasks[i]) }

        // *** For each Task: transfer header, Context, attributes
        let sTaskInstanceId = responseTasks[i].id;

        // *** TASK HEADER - RAW
        let wrappedJson = {
            id: sTaskInstanceId,
            workflowId: sWorkflowInstanceId,
            orgRawResponse: JSON.stringify(responseTasks[i])
        }

        if (!bLoadRawFromHanaDb) {
            let result = await UPSERT.into (TSHeaderRawDB, [wrappedJson]) 
            if (bShowUpdatesInLog) { LOG.info("     UPSERT TSHeaderRawDB " + sTaskInstanceId + " (" + sWorkflowInstanceId + ") to Raw DB: ", result) }            
//            console.log("     UPSERT TSHeaderRawDB " + sTaskInstanceId + " (" + sWorkflowInstanceId + ") to Raw DB: ", result)
        }
        nTaskCount++

        if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
            const aAPITaskHeaderChecksum = calcChecksum(responseTasks[i])
            const aHANADBTaskHeaderJson = await loadTaskHeaderHANADBJsonData(req,bpa_api,sTaskInstanceId)
            const aHANADBTaskHeaderChecksum = calcChecksum(aHANADBTaskHeaderJson)
            
            // Compare checksums: SAP BPA API vs HANA DB
            compareChecksums(nCurrentWFLevel,aAPITaskHeaderChecksum,aHANADBTaskHeaderChecksum,true,"Task Header",sWorkflowInstanceId,sTaskInstanceId,"","TASK")            
        }

        // *** TASK HEADER - NORMALIZED
        responseTasks[i].workflow_id = sWorkflowInstanceId

        let sRecipientUsersString = ""; let sRecipientGroupsString = ""
        for (let index = 0; index < responseTasks[i].recipientUsers.length; index++) {
            const element = responseTasks[i].recipientUsers[index];
            if (index > 0) sRecipientUsersString = sRecipientUsersString + ","            
            sRecipientUsersString = sRecipientUsersString + " " + element;
        }
        responseTasks[i].recipientUsersString = sRecipientUsersString
        
        for (let index = 0; index < responseTasks[i].recipientGroups.length; index++) {
            const element = responseTasks[i].recipientGroups[index];
            if (element !== "SCP_AE_FIREFIGHTER") {
                if (sRecipientGroupsString.length !== 0) sRecipientGroupsString = sRecipientGroupsString + ","
                sRecipientGroupsString = sRecipientGroupsString + " " + element;    
            } 
        }
        responseTasks[i].recipientGroupsString = sRecipientGroupsString

        // NOTE! There is a difference between single task in flow is approved/rejected and the complete WF is approved/rejected...
        // determine if task is approved or rejected:
        await determineApproveReject(sWorkflowInstanceId)

        responseTasks[i].rootWorkflowInstanceId = sRootWorkflowId

        let oTaskNormData = {
            id                  : responseTasks[i].id,
            activityId          : responseTasks[i].activityId,
            definitionId        : responseTasks[i].definitionId,
            definitionVersion   : responseTasks[i].definitionVersion,
            description         : responseTasks[i].description, 
            subject             : responseTasks[i].subject,
            status              : responseTasks[i].status, // "RUNNING",
            processor           : responseTasks[i].processor,
            priority            : responseTasks[i].priority,
            applicationScope    : responseTasks[i].applicationScope,
            createdBy           : responseTasks[i].createdBy, 
            createdAt           : responseTasks[i].createdAt, // "2024-04-15T08:29:29.386Z"
            claimedAt           : responseTasks[i].claimedAt,
            lastChangedAt       : responseTasks[i].lastChangedAt,
            completedAt         : responseTasks[i].completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            dueDate             : responseTasks[i].dueDate,
            rootWorkflowInstanceId : responseTasks[i].rootWorkflowInstanceId,
            workflowInstanceId  : responseTasks[i].workflowInstanceId,
            workflowDefinitionId: responseTasks[i].workflowDefinitionId,

            workflow_id         : sWorkflowInstanceId,
            recipientUsers      : responseTasks[i].recipientUsers,
            recipientGroups     : responseTasks[i].recipientGroups,
            taskComment         : ""
        }

        // **** Added TRY catch - BEGIN: DAK20250204
        try {
            let result = await UPSERT.into (TSHeaderNormDB, oTaskNormData ) 
            if (bShowUpdatesInLog) { LOG.info("     UPSERT TSHeaderNormDB " + sTaskInstanceId + " to NORM DB: ", result) }     
            //console.log("     UPSERT TSHeaderNormDB " + sTaskInstanceId + " to NORM DB: ", await UPSERT.into (TSHeaderNormDB, oTaskNormData ) )
        } catch (e) {
            // 20250306 INSERT error in ERROR LOG TABLE
            const sErrorMessage = "ERROR at UPSERT TSHeaderNormDB TS ID: " + sTaskInstanceId + " - " + e
            LOG.error(sErrorMessage)
            await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
        };
        // **** Added TRY catch - END: DAK20250204
    
        // ****** TASK CONTEXT ******
        let responseContext = null
        if (bLoadRawFromHanaDb) {
            responseContext = await loadTaskContextHANADBJsonData(req,bpa_api,sTaskInstanceId); 
//            if (responseContext.length !== 0) console.log("READ Task context FROM RAW DB - responseContext: ", responseContext)    
        } else {
            let sPath = "/workflow/rest/v1/task-instances/"+sTaskInstanceId+"/context";
            [responseContext,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);    
//            if (responseContext.length !== 0) console.log("READ task context from BPA - responseContext: ", responseContext)    
        }        

        if (Object.keys(responseContext).length === 0) {  // NO TASK CONTEXT skip all context related processing
            LOG.info("  NO TASK CONTEXT FOUND for Task: " + sTaskInstanceId);
        } else {

            // *** TASK CONTEXT - RAW
            wrappedJson = {
                id: sTaskInstanceId,
                orgRawResponse: JSON.stringify(responseContext)
            }
            if (!bLoadRawFromHanaDb) {
                const resultContext = await UPSERT.into (TSContextRawDB, [wrappedJson])  // result = 
                //console.log("     UPSERT TSContextRawDB " + sTaskInstanceId + " (" + sWorkflowInstanceId + ") to Raw DB: ", resultContext)    
            }

            if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
                const aAPITaskContextChecksum = calcChecksum(responseContext)
                const aHANADBTaskContextJson = await loadTaskContextHANADBJsonData(req,bpa_api,sTaskInstanceId)
                const aHANADBTaskContextChecksum = calcChecksum(aHANADBTaskContextJson)

                // Compare checksums: SAP BPA API vs HANA DB
                compareChecksums(nCurrentWFLevel,aAPITaskContextChecksum,aHANADBTaskContextChecksum,true,"Task Context",sWorkflowInstanceId,sTaskInstanceId,"","TASK")            
            }

            // *** TASK CONTEXT - NORMALIZED

// BEGIN: REMOVE writing to TSCONTEXTNORMDB as we now use TSGENCONTEXTNORMDB 
/*          let sDocumentDateFetched = null

            if (typeof responseContext.previousApproverComments !== "undefined" ) {

                for (var index = 0; index < responseContext.previousApproverComments.length; index++){
                    var obj = responseContext.previousApproverComments[index];
                    for (var key in obj){
                        if (key.includes("date")) { // dynamically handles both date_1 and dateAndTime fields 
                            sDocumentDateFetched = obj[key]
                        }
                    }
                }  
        
                wrappedJson = {
                        task_id: sTaskInstanceId,
                        prevApprComment_approver:   responseContext.previousApproverComments[0].approver,
                        prevApprComment_comment:    responseContext.previousApproverComments[0].comment,
                        prevApprComment_date:       sDocumentDateFetched, // date_1 or dateAndTime,
                        document_area:              responseContext.document[0].area,
                        document_createdBy:         responseContext.document[0].createdBy,
                        document_date:              responseContext.document[0].date,
                        document_ID:                responseContext.document[0].documentID,
                        document_type:              responseContext.document[0]._type,
                        openDocumentSAPWebGUILink:  responseContext.openDocumentSAPWebGUILink.link
                } 

                let result = await UPSERT.into (TSContextNormDB, wrappedJson) 
                if (bShowUpdatesInLog) { LOG.info("     UPSERT TSContextNormDB " + sTaskInstanceId + " to NORM DB: ", result) }  
                console.log("     UPSERT TSContextNormDB " + sTaskInstanceId + " to NORM DB: ", await UPSERT.into (TSContextNormDB, wrappedJson) )
            }
*/
            // END: REMOVE writing to TSCONTEXTNORMDB as we now use TSGENCONTEXTNORMDB 

            // *** TASK GENERIC CONTEXT - NORMALIZED ***
            let objContext = responseContext
            let aTSGenContextArray = []        
            let nIterationLevel = 0;
            //aTSGenContextArray = await iterateThrough(objContext,false,null,nIterationLevel,sTaskInstanceId,aTSGenContextArray,true) // boolean bTask set to true
            [aTSGenContextArray,oTaskCommentsPerType] = iterateThrough(objContext,false,null,nIterationLevel,sTaskInstanceId,aTSGenContextArray,true,null,oTaskCommentsPerType);
            await deleteAndUpdateTSGenContextData(aTSGenContextArray,sTaskInstanceId,bShowUpdatesInLog,sRootWorkflowId,sWorkflowInstanceId,sLoadType);
        }


        // ****** TASK ATTRIBUTES ****** NOTE !!!: no data at the moment so not relevant for normalization table
        sPath = "/workflow/rest/v1/task-instances/"+sTaskInstanceId+"/attributes";
        let responseAttributes = null;
        [responseAttributes,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);
        if (bDetailedLog === true) { LOG.info(" task attributes response: ", responseAttributes) }
        if (Object.keys(responseAttributes).length === 0) {  // end condition
//            console.log("  NO TASK ATTRIBUTES FOUND for Task: " + sTaskInstanceId)
        } else {
            wrappedJson = {
                id: sTaskInstanceId,
                orgRawResponse: JSON.stringify(responseAttributes)
            }
            result = await UPSERT.into (TSAttributesRawDB, [wrappedJson])
            if (bShowUpdatesInLog) { LOG.info("     UPSERT TSAttributesRawDB " + sTaskInstanceId + " (" + sWorkflowInstanceId + ") to Raw DB: ", result) }     
            //console.log("     UPSERT TSAttributesRawDB " + sTaskInstanceId + " (" + sWorkflowInstanceId + ") to Raw DB: ", result)    
        }

        i++;

    };  // END - WHILE tasks

    return [oTaskCommentsPerType,nTaskCount,oApiCallStats];
}

const deleteAndUpdateTSGenContextData = async (aTSGenContextInputArray,sTaskInstanceId,bShowUpdatesInLog,sRootWorkflowId,sWorkflowInstanceId,sLoadType) => {
    const { TSGenContextNormDB } = cds.entities('bpamon.db') 

    // delete all old TSGENCONTEXTNORMDB entries for workflow
    const resultDelete =  await DELETE.from(TSGenContextNormDB) .where ({ task_id: sTaskInstanceId })    
//    console.log("     DELETE TSGenContextNormDB " + sTaskInstanceId + " from NORM GEN DB: ", resultDelete)  

    // **** Added TRY catch - BEGIN: DAK20250204
    try {
        // write new TSGENCONTEXTNORMDB entries for workflow
        const resultWrite = await UPSERT.into (TSGenContextNormDB).entries(aTSGenContextInputArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT TSGenContextNormDB " + sTaskInstanceId + " to NORM GEN DB.", resultWrite) }  
        //console.log("     UPSERT TSGenContextNormDB " + sTaskInstanceId + " to NORM GEN DB.") // REMOVED output of resultWrite as it is displayed as array when deployed to BTP   
    } catch (e) {
        // 20250306 INSERT error in ERROR LOG TABLE
        const sErrorMessage = "ERROR at UPSERT TSGenContextNormDB TS ID: " + sTaskInstanceId + " - " + e
        LOG.error(sErrorMessage)
        await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
    }
    // **** Added TRY catch - END: DAK20250204

}

// ********************************
// *** WORKFLOW component transfers
// ********************************

const transferWorkflowInstanceLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId,sRootWorkflowId,stringWithSpaces,bOnlyUpdate,bComparisonTest,nCurrentWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats) => {
//    let stringWithSpaces = ' '.repeat(numOfSpaces*3);
    let response = null

    if (bLoadRawFromHanaDb) { // Load RAW data from HANA DB instead of BPA API
        // read orgRawResponse field from HANA DB for Workflow Header and Attributes
        response = await loadWorkflowHeaderHANADBJsonData(req,bpa_api,sWorkflowInstanceId)
        if (response.length === 0) {

            if (sRootWorkflowId === sWorkflowInstanceId) {
                LOG.info("  Initial load HANA DB raw to HANA DB normalized table load: ROOT WF " + sWorkflowInstanceId + " not found in HANA DB. Skipping transfer.")    
            }
            // return 0
            return ["",nHighestContextTypeNr,nWFHeaderCount,oApiCallStats]
        }

        response.attributes = await loadWorkflowAttrHANADBJsonData(req,bpa_api,sWorkflowInstanceId)

    } else {
        // ------ READ from LIVE API ------
        const sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "?$expand=attributes"; 
        [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);   
    }

    // Read out attributes
    const sWFAttributes = JSON.parse(JSON.stringify(response.attributes));
    delete response.attributes

    const sWorkflowStatus = response.status
    const sWorkflowDefinitionId = response.definitionId
    const sParentWorkflowId = response.parentInstanceId
    const sWorkflowHeaderSubject = response.subject
    let sCreatedInDbAt = null
    let sUpdatedInDbAt = null

    // Register which Approval type workflows are used in this flow. Used for Task comment processing.
    if (sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3") { // 3 is highest, always set this without check
        nHighestContextTypeNr = 3;
    } else if ((sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType2") && ( nHighestContextTypeNr < 2 ) ) {
        nHighestContextTypeNr = 2;
    } else if ((sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType1") && ( nHighestContextTypeNr < 1 ) ) {
        nHighestContextTypeNr = 1;
    }
//    console.log("sWorkflowDefinitionId: " + sWorkflowDefinitionId + " - nHighestContextTypeNr now: " + nHighestContextTypeNr)

    // ------------------------
    // Storage of WF Header
    // ------------------------    
    const { WFHeaderRawDB, WFHeaderNormDB } = cds.entities('bpamon.db') 
    let wrappedJson = {}

    if (bOnlyUpdate) {  // UPDATE scenario
        sUpdatedInDbAt = req.timestamp  
        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            updatedInDbAt   : sUpdatedInDbAt,
            orgRawResponse  : JSON.stringify(response)
        }    

        if (!bLoadRawFromHanaDb) {
            const resultUpdate =  await UPDATE (WFHeaderRawDB,sWorkflowInstanceId) .with(wrappedJson) // const resultUpdate = 
        }

        // Store normalized entry in DB with UPDATE timestamp
        let jsonArray = [];   

        // Need to map fields individually to control no new fields are suddenly passed from BPA
        let wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : response.definitionVersion,
            subject             : response.subject,
            status              : response.status,
            businessKey         : response.businessKey,
            parentInstanceId    : response.parentInstanceId,
            rootInstanceId      : response.rootInstanceId,
            applicationScope    : response.applicationScope,
            projectId           : response.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : response.projectVersion, // "1.0.1",
            startedBy           : response.startedBy, 
            completedAt         : response.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : response.startedAt, // "2024-04-15T08:29:29.386Z"
//            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : response.environmentId
        }

        jsonArray.push(wrappedJsonNormalized); 
        let resultUpdateHeader = await UPSERT.into (WFHeaderNormDB, jsonArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdateHeader) }

    } else {  // CREATE scenario
        sCreatedInDbAt = req.timestamp
        sUpdatedInDbAt = null    
        wrappedJson = {
            id              : sWorkflowInstanceId,
            definitionId    : sWorkflowDefinitionId,
            status          : sWorkflowStatus,
            parentWorkflowId: sParentWorkflowId,
            startedAt       : response.startedAt,
            createdInDbAt   : sCreatedInDbAt,
            updatedInDbAt   : sUpdatedInDbAt,
            rootWorkflowId  : sRootWorkflowId, //!!! Need main workfow id            
            orgRawResponse: JSON.stringify(response)
        }

        if (!bLoadRawFromHanaDb) {
            const resultCreate = await UPSERT.into (WFHeaderRawDB, [wrappedJson])  // const resultCreate = 
//            console.log(stringWithSpaces + "UPSERT WFHeaderRawDB " + sWorkflowInstanceId + " to Raw DB: ", resultCreate)
        }
        
        if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
            const aAPIWfHeaderChecksum = calcChecksum(response)
            const aHANADBWfHeaderJson = await loadWorkflowHeaderHANADBJsonData(req,bpa_api,sWorkflowInstanceId)
            const aHANADBWfHeaderChecksum = calcChecksum(aHANADBWfHeaderJson)
        
            // Compare checksums: SAP BPA API vs HANA DB 
            compareChecksums(nCurrentWFLevel,aAPIWfHeaderChecksum,aHANADBWfHeaderChecksum,true,sWorkflowHeaderSubject,sWorkflowInstanceId,"","","WFHEADER")            
        }

        // --------------------------------------------------
        // Store normalized entry in DB with CREATE timestamp
        // --------------------------------------------------
        let jsonArray = [];   

        // Need to map fields individually to control no new fields are suddenly passed from BPA
        let wrappedJsonNormalized = {
            id                  : sWorkflowInstanceId,
            definitionId        : sWorkflowDefinitionId,
            definitionVersion   : response.definitionVersion,
            subject             : response.subject,
            status              : response.status,
            businessKey         : response.businessKey,
            parentInstanceId    : response.parentInstanceId,
            rootInstanceId      : response.rootInstanceId,
            applicationScope    : response.applicationScope,
            projectId           : response.projectId, // "eu10.tse-dev-eu10.davidformlinks",
            projectVersion      : response.projectVersion, // "1.0.1",
            startedBy           : response.startedBy, 
            completedAt         : response.completedAt, // null or timestamp "2024-04-15T08:29:29.386Z" 
            startedAt           : response.startedAt, // "2024-04-15T08:29:29.386Z"
            createdInDbAt       : sCreatedInDbAt,
            updatedInDbAt       : sUpdatedInDbAt,
            environmentId       : response.environmentId
        }

        jsonArray.push(wrappedJsonNormalized); 

        let resultCreateHeader = await UPSERT.into (WFHeaderNormDB, jsonArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultCreateHeader) }
//        console.log("     UPSERT WFHeaderNormDB " + sWorkflowInstanceId + " to NORM DB: ", await UPSERT.into (WFHeaderNormDB, jsonArray) )

    }

    nWFHeaderCount++
    // TODO: remove
    //nWFHeaderMassTotalCount++

    // ------------------------
    // Storage of WF attributes
    // ------------------------
    if (Object.keys(sWFAttributes).length === 0) {  // end condition, No WF attributes found
        return [sWorkflowDefinitionId,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats];
    } 

    const { WFAttributesRawDB, WFAttributesNormDB } = cds.entities('bpamon.db') 
    let wrappedJsonAttributes = {
        workflow_id     : sWorkflowInstanceId,
        counter         : 0,
        orgRawResponse  : JSON.stringify(sWFAttributes)
    }
    if (!bLoadRawFromHanaDb) {
        await UPSERT.into (WFAttributesRawDB, [wrappedJsonAttributes])     // const resultAttributes = 
    //    console.log("     UPSERT WFAttributesRawDB " + sWorkflowInstanceId + " - " + " to Raw DB: ", resultAttributes)
    }

    // compare WF attributes BPA API vs HANA DB
    if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
        const aAPIWfAttrChecksum = calcChecksum(sWFAttributes)
        const aHANADBWfAttrJson = await loadWorkflowAttrHANADBJsonData(req,bpa_api,sWorkflowInstanceId)
        const aHANADBWfAttrChecksum = calcChecksum(aHANADBWfAttrJson)

        // Compare checksums: SAP BPA API vs HANA DB
        compareChecksums(nCurrentWFLevel,aAPIWfAttrChecksum,aHANADBWfAttrChecksum,true,"WF Attributes",sWorkflowInstanceId,"","","WFATTRIBUTES")
    }
    

    let sType = null; let sAreaCode = null; let sCreatedBy = null; let sBusinessKey = null; let sCompanyCode = null;
    for (var index = 0; index < sWFAttributes.length; index++) {
        if (sWFAttributes[index].id === "type") { sType = sWFAttributes[index].value }
        if (sWFAttributes[index].id === "areacode") { sAreaCode = sWFAttributes[index].value }
        if (sWFAttributes[index].id === "createdby") { sCreatedBy = sWFAttributes[index].value }
        if (sWFAttributes[index].id === "businesskey") { sBusinessKey = sWFAttributes[index].value }
        if (sWFAttributes[index].id === "companycode") { sCompanyCode = sWFAttributes[index].value }
    }

    wrappedWFAttributesJson = {
        workflow_id : sWorkflowInstanceId,
        type        : sType,
        areaCode    : sAreaCode,
        createdBy   : sCreatedBy,
        businessKey : sBusinessKey,
        companyCode : sCompanyCode
    }
    
    let jsonArray = [];   
    jsonArray.push(wrappedWFAttributesJson);
    jsonArray[0].createdInDbAt = sCreatedInDbAt
    jsonArray[0].updatedInDbAt = sUpdatedInDbAt

    let resultUpdateAttributes = await UPSERT.into (WFAttributesNormDB, jsonArray)
    if (bShowUpdatesInLog) { LOG.info("     UPSERT WFAttributesNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdateAttributes) }

    return [sWorkflowDefinitionId,nHighestContextTypeNr,nWFHeaderCount,oApiCallStats]

} 

const transferWorkflowInstanceContextLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId,bComparisonTest,nCurrentWFLevel,bLoadRawFromHanaDb,sWorkflowDefinitionId,bShowUpdatesInLog,sLoadType,oTaskCommentsPerType,sLoadLoggingId,oApiCallStats) => {

    const { WFContextRawDB, WFContextNormDB } = cds.entities('bpamon.db') 

    let sHANADBWfContextJsonAsString = ""
    let response = null
    if (bLoadRawFromHanaDb) {  // 
        response = await loadWorkflowAllContextHANADBJsonData(req,bpa_api,sWorkflowInstanceId) 
        sHANADBWfContextJsonAsString = response
        if (response.length === 0) { 
//            LOG.info("transferWorkflowInstanceContextLiveToRawDB - WF " + sWorkflowInstanceId + " not found in HANA DB. Skipping transfer.")
//            return 0
            return [oTaskCommentsPerType,oApiCallStats];
        }
    } else {
        // ------ READ from LIVE API ------
        let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/context";
        [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);

        const nChunkSize = 5000
        let remainingResponseLength = JSON.stringify(response).length
        let splitResponse = JSON.stringify(response).match(/(.{1,5000})/g)
    
        let nCounter = 0;

        while (remainingResponseLength > 0) {
            // ------ WRITE TO DB ------   
            let wrappedJson = {
                workflow_id     : sWorkflowInstanceId,
                counter         : nCounter,
                orgRawResponse  : splitResponse[nCounter]     // JSON.stringify(response)
            }
            const result = await UPSERT.into (WFContextRawDB, [wrappedJson])  // const result =  
    //        console.log("     UPSERT WFContextRawDB " + sWorkflowInstanceId + " - " + nCounter + " to Raw DB: ", result)
            remainingResponseLength = remainingResponseLength - nChunkSize;
            
            // assemble full WF context from HANA DB, before comparing WF Context BPA API vs HANA DB
            if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
                sHANADBWfContextJsonAsString = sHANADBWfContextJsonAsString + await loadWorkflowContextHANADBJsonData(req,bpa_api,sWorkflowInstanceId,nCounter)
            }
            nCounter++
        }

    }

    // Write length information
    //console.log("  ------> CONTEXT LOG JSON.stringify(response).length: <------", JSON.stringify(response).length);


    if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
        const aHANADBWfContextJson = JSON.parse(sHANADBWfContextJsonAsString)

        /*        console.log("nCounter: ", nCounter-1)
        console.log("... API response AS STRING -> still same length after split: ", JSON.stringify(response).length)
        console.log("... aHANADBWfContextJson AS STRING length: ", aHANADBWfContextJson.length)
        console.log("... JSON BPA API - WF context size: ", Object.keys(response).length)
        console.log("... JSON HAND DB size - WF context size: ", Object.keys(aHANADBWfContextJson).length) */

/*        console.log(" ")
        console.log("----------------------------------------------------------------")
        console.log("aHANADBWfContextJson AS STRING   : ", aHANADBWfContextJson)

        console.log(" ")
        console.log("----------------------------------------------------------------")
        console.log("WF Context aJsonStruc: ", aJsonStruc)

        // need to concatenate HANA DB response parts into single large WF context response, due to formatting logic
        console.log(" ")
        console.log("----------------------------------------------------------------")
        console.log("WF context API response : ", response)
        console.log("----------------------------------------------------------------")
//        console.log("aHANADBWfContextJson    : ", aHANADBWfContextJson)
*/
        const aAPIWfContextChecksum = calcChecksum(response)
        const aHANADBWfContextChecksum = calcChecksum(aHANADBWfContextJson)            

//        console.log("aAPIWfContextChecksum    : ", aAPIWfContextChecksum)
//        console.log("aHANADBWfContextChecksum : ", aHANADBWfContextChecksum)

        // Compare checksums: SAP BPA API vs HANA DB
        compareChecksums(nCurrentWFLevel,aAPIWfContextChecksum,aHANADBWfContextChecksum,true,"WF Context",sWorkflowInstanceId,"","","WFCONTEXT")

    }

    // *** Map to table WFContextNormDB ***
 
    let sStartEvent = response.startEvent
    let sRulesType1 = null; let sRulesType2 = null; let sRulesType3 = null; 
    let sBusinessKey = null;
    let sDocumentDetailsType = null; let sDocumentDetailsCreatedBy = null; let sDocumentDetailsCreatedByUserType = null; let sDocumentDetailsDocumentId = null; 
    let sDocumentDetailsAreaCode = null; let sDocumentDetailsAreaDescr = null; let sDocumentDetailsDate = null; 
    let sRulesType1ApproverType = null; let sRulesType1Approver = null; let sRulesType2ApproverGroup1 = null; let sRulesType2ApproverGroup1Mail = null; 
    let bRulesType3IceApproval = null;

    if (typeof sStartEvent.processdetails !== "undefined") {
        sBusinessKey = sStartEvent.processdetails.BusinessKey
    }

    if (typeof sStartEvent.rulestype1 !== "undefined") {
        //sRulesType1 = sStartEvent.rulestype1 
        sRulesType1ApproverType = sStartEvent.rulestype1.ApproverType  
        sRulesType1Approver = sStartEvent.rulestype1.Approver
    }
    if (typeof sStartEvent.rulestype2 !== "undefined") {
        //sRulesType2 = sStartEvent.rulestype2
        sRulesType2ApproverGroup1 = sStartEvent.rulestype2.ApproverGroup1
        sRulesType2ApproverGroup1Mail = sStartEvent.rulestype2.ApproverGroup1Mail
    }
    if (typeof sStartEvent.rulestype3 !== "undefined") {
        //sRulesType3 = sStartEvent.rulestype3
        bRulesType3IceApproval = sStartEvent.rulestype3.IceApproval
    }

    if (typeof sStartEvent.documentdetails !== "undefined") {
        sDocumentDetailsType = sStartEvent.documentdetails.Type 
        sDocumentDetailsCreatedBy  = sStartEvent.documentdetails.CreatedBy
        sDocumentDetailsDocumentId = sStartEvent.documentdetails.DocumentId
        sDocumentDetailsAreaCode = sStartEvent.documentdetails.AreaCode
        sDocumentDetailsAreaDescr = sStartEvent.documentdetails.AreaDescr
        sDocumentDetailsCreatedByUserType = sStartEvent.documentdetails.CreatedByUserType 
        sDocumentDetailsDate = sStartEvent.documentdetails.Date
    }

    let wrappedWFContextJson = {
        workflow_id                            : sWorkflowInstanceId,
        se_processDetails_BusinessKey          : sBusinessKey,
        se_rulesType1_ApproverType             : sRulesType1ApproverType,
        se_rulesType1_Approver                 : sRulesType1Approver, 
        se_rulesType2_ApproverGroup1           : sRulesType2ApproverGroup1,
        se_rulesType2_ApproverGroup1Mail       : sRulesType2ApproverGroup1Mail,
        se_rulesType3_IceApproval              : bRulesType3IceApproval,
        se_documentDetails_Type                : sDocumentDetailsType,
        se_documentDetails_CreatedBy           : sDocumentDetailsCreatedBy,
        se_documentDetails_DocumentId          : sDocumentDetailsDocumentId,
        se_documentDetails_AreaCode            : sDocumentDetailsAreaCode,
        se_documentDetails_AreaDescr           : sDocumentDetailsAreaDescr,
        se_documentDetails_CreatedByUserType   : sDocumentDetailsCreatedByUserType,
        se_documentDetails_Date                : sDocumentDetailsDate
    }

    let sCreatedInDbAt = null; let sUpdatedInDbAt = null
    sCreatedInDbAt = req.timestamp
    sUpdatedInDbAt = null    

    let jsonArray = [];   
    jsonArray.push(wrappedWFContextJson);
    jsonArray[0].createdInDbAt = sCreatedInDbAt
    jsonArray[0].updatedInDbAt = sUpdatedInDbAt


    try {
        let resultUpdateContext = await UPSERT.into (WFContextNormDB, jsonArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT WFContextNormDB " + sWorkflowInstanceId + " to NORM DB: ", resultUpdateContext) }
    } catch (e) {
        // 20250306 INSERT error in ERROR LOG TABLE
        const sErrorMessage = "ERROR at UPSERT WFContextNormDB WF ID: " + sWorkflowInstanceId + " - " + e
        LOG.error(sErrorMessage)
        const sRootWorkflowId = "unknown"
        await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)        
    }

    // *** Generic WF Context storage ***
    let obj = response
    //let obj = response.process_processUtilCommentListToListOfString_5 // FOR TESTING
    let aWFGenContextArray = []
    let nIterationLevel = 0;

//    aWFGenContextArray = await iterateThrough(obj,false,null,nIterationLevel,sWorkflowInstanceId,aWFGenContextArray,false,sWorkflowDefinitionId,aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3) // boolean bTask set to false
    [aWFGenContextArray,oTaskCommentsPerType] = iterateThrough(obj,false,null,nIterationLevel,sWorkflowInstanceId,aWFGenContextArray,false,sWorkflowDefinitionId,oTaskCommentsPerType); // boolean bTask set to false
    await deleteAndUpdateWFGenContextData(aWFGenContextArray,sWorkflowInstanceId,bShowUpdatesInLog,sLoadType,sLoadLoggingId);
            
        // TROUBLESHOOTING CODE - BEGIN:
        /* for (let index = 0; index < aWFGenContextArray.length; index++) {
            const element = aWFGenContextArray[index];
        //    console.log("WF GEN Context element: ", element)
        } */
        // TROUBLESHOOTING CODE - END

//    return 0
    return [oTaskCommentsPerType,oApiCallStats];
}

const deleteAndUpdateWFGenContextData = async (aWFGenContextInputArray,sWorkflowInstanceId,bShowUpdatesInLog,sLoadType,sLoadLoggingId) => {
    const { WFGenContextNormDB } = cds.entities('bpamon.db') 

    // delete all old WFGENCONTEXTNORMDB entries for workflow
    const resultDelete =  await DELETE.from(WFGenContextNormDB) .where ({ workflow_id: sWorkflowInstanceId })    
//    console.log("     DELETE WFGenContextNormDB " + sWorkflowInstanceId + " from NORM GEN DB: ", resultDelete)  

    // write new WFGENCONTEXTNORMDB entries for workflow

    // **** Added TRY catch - BEGIN: DAK20250204
    try {
        const resultUpdateGenContext = await UPSERT.into (WFGenContextNormDB).entries(aWFGenContextInputArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT WFGenContextNormDB " + sWorkflowInstanceId + " to NORM DB: ") }

    } catch (e) {
        // 20250306 INSERT error in ERROR LOG TABLE
        const sErrorMessage = "ERROR at UPSERT WFGenContextNormDB WF ID: " + sWorkflowInstanceId + " - " + e
        LOG.error(sErrorMessage)
        const sRootWorkflowId = "unknown"
        await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
    }
    // **** Added TRY catch - END: DAK20250204

};


const isStringsArray = arr => arr.every(i => typeof i === "string");

const iterateThrough = (obj,bParentObjectisArray,sParent,nIterationLevel,sWorkflowInstanceId,aWFGenContextArray,bTask,sWorkflowDefinitionId,oTaskCommentsPerType) => {

    nIterationLevel++

    Object.keys(obj).forEach(key => {

        let oWFGenContextRow = {}
        if (bTask) {
            oWFGenContextRow = { task_id : null, ID : null, parent : null, entryType : null, name : null, value : null }
            oWFGenContextRow.task_id = sWorkflowInstanceId
        } else {
            oWFGenContextRow = { workflow_id : null, ID : null, parent : null, entryType : null, name : null, value : null , workflowId : null }
            oWFGenContextRow.workflow_id = sWorkflowInstanceId
            oWFGenContextRow.workflowId = sWorkflowInstanceId   // transfer also to non-associated field
        }
        let sCurrentRowId = crypto.randomUUID()
        oWFGenContextRow.ID = sCurrentRowId
        oWFGenContextRow.parent = sParent
        oWFGenContextRow.hierarchyLevel = nIterationLevel

        let bCurrentObjectisArray = false

//        console.log(" ")
//        console.log("key: " + key + " obj[key]: " + obj[key] + " - incoming bParentObjectisArray: ", bParentObjectisArray)

//        if (bParentObjectisArray) { // if parent object is an array, should we then push the array index key anyway to identify there are more rows?
//            bCurrentObjectisArray = Array.isArray(obj[key])            
//            // we skip the current item, so pass previous parent 
//            aWFGenContextArray = iterateThrough(obj[key],bCurrentObjectisArray,sParent,sWorkflowInstanceId,aWFGenContextArray)
//        } else {
            if (typeof obj[key] === 'object') {  // object, navigate further down
                bCurrentObjectisArray = Array.isArray(obj[key]);
//                console.log("NODE key: " + key + " obj[key]: " + obj[key]  + " - isArray?: " + bCurrentObjectisArray)

                // *** Extract Task comments logic
                [oTaskCommentsPerType] = extractTaskCommentsFromWFContext(sWorkflowDefinitionId,key,obj,oTaskCommentsPerType);

                oWFGenContextRow.entryType = "NODE"
                oWFGenContextRow.name = key
                oWFGenContextRow.value = null
                aWFGenContextArray.push(oWFGenContextRow)

//console.log(" ... iterateThrough - bCurrentObjectisArray : ", bCurrentObjectisArray)
//console.log(" ... iterateThrough - obj[key] : ", obj[key])

                // check if elements of array are all strings instead of json, then we should pass string and not drill down
                if ((bCurrentObjectisArray) &&  (isStringsArray(obj[key]))) {
//                    console.log("NODE - is current array only strings: " + isStringsArray(obj[key]))
//                    if (isStringsArray(obj[key])) {
                        // loop over strings in array and store them
                        let array = obj[key]
                        for (let index = 0; index < array.length; index++) {
                            const element = array[index];
//                            console.log("index: " + index + " element: " + element)

//                            let oWFGenContextRow = { workflow_id : null, ID : null, parent : null, entryType : null, name : null, value : null }
//                            oWFGenContextRow.workflow_id = sWorkflowInstanceId

                            // Check if workflow or task
                            let oWFGenContextRow = {}
                            if (bTask) {
                                oWFGenContextRow = { task_id : null, ID : null, parent : null, entryType : null, name : null, value : null }
                                oWFGenContextRow.task_id = sWorkflowInstanceId
                            } else {
                                oWFGenContextRow = { workflow_id : null, ID : null, parent : null, entryType : null, name : null, value : null, workflowId : null }
                                oWFGenContextRow.workflow_id = sWorkflowInstanceId
                                oWFGenContextRow.workflowId = sWorkflowInstanceId   // transfer also to non-associated field
                            }

                            oWFGenContextRow.ID = crypto.randomUUID()
                            oWFGenContextRow.parent = sCurrentRowId

                            oWFGenContextRow.entryType = "FIELD"
                            oWFGenContextRow.name = index.toString()
                            oWFGenContextRow.value = element
                            aWFGenContextArray.push(oWFGenContextRow)                        
                        }
//                    } else {
//                        aWFGenContextArray = iterateThrough(obj[key],bCurrentObjectisArray,oWFGenContextRow.ID,sWorkflowInstanceId,aWFGenContextArray,bTask)    
//                    }
                } else {
                    //aWFGenContextArray = iterateThrough(obj[key],bCurrentObjectisArray,oWFGenContextRow.ID,nIterationLevel,sWorkflowInstanceId,aWFGenContextArray,bTask,sWorkflowDefinitionId,aTaskCommentsListSubmitToApproval,aTaskCommentsListType1,aTaskCommentsListType2,aTaskCommentsListType3)    
                    [aWFGenContextArray,oTaskCommentsPerType] = iterateThrough(obj[key],bCurrentObjectisArray,oWFGenContextRow.ID,nIterationLevel,sWorkflowInstanceId,aWFGenContextArray,bTask,sWorkflowDefinitionId,oTaskCommentsPerType)                        
                }

            } else {  // NOT object. STOP navigating
//                console.log("FIELD key: " + key + " : " + obj[key])
                let sValue = ""
                if (typeof obj[key] !== "string") { // FIELD value is not string
                    sValue = obj[key].toString() 
                } else {
                    sValue = obj[key]
                }
                oWFGenContextRow.entryType = "FIELD"
                oWFGenContextRow.name = key
                oWFGenContextRow.value = sValue
                aWFGenContextArray.push(oWFGenContextRow)
            }        
//        }

    })

    //return aWFGenContextArray
    return [aWFGenContextArray,oTaskCommentsPerType];
};

const extractTaskCommentsFromWFContext = (sWorkflowDefinitionId,key,obj,oTaskCommentsPerType) => {
    
    // Extract and check the task comment list for each occurrence of structure 'process_processUtilAppendComment_' of the relevant subflows, 
    // so we have the longest task comment list for each subflow at any given time    

    if (key.startsWith("process_processUtilAppendComment_")) {
            //console.log("AppendComment... NODE key: " + key + " obj[key]: " + obj[key])
            //console.log("extractTaskCommentsFromWFContext - sWorkflowDefinitionId: ", sWorkflowDefinitionId) 

        let aCommentList = obj[key].commentlist

        if (sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType3") {  // change to WF definition id check
            // store new comments array if it has more entries than previous
            if (aCommentList.length > oTaskCommentsPerType.aTaskCommentsListType3.length) {
                oTaskCommentsPerType.aTaskCommentsListType3 = aCommentList.slice()
            } 
        }

        if (sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType2") {  // change to WF definition id check
            // store new comments array if it has more entries than previous
            if (aCommentList.length > oTaskCommentsPerType.aTaskCommentsListType2.length) {
                oTaskCommentsPerType.aTaskCommentsListType2 = aCommentList.slice()
            } 
        }

        if (sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicApproveType1") {  // change to WF definition id check
            // store new comments array if it has more entries than previous
            if (aCommentList.length > oTaskCommentsPerType.aTaskCommentsListType1.length) {
                oTaskCommentsPerType.aTaskCommentsListType1 = aCommentList.slice()
            } 
        }

        if (sWorkflowDefinitionId === "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitToApproval") {  // change to WF definition id check
            // store new comments array if it has more entries than previous
            if (aCommentList.length > oTaskCommentsPerType.aTaskCommentsListSubmitToApproval.length) {
                oTaskCommentsPerType.aTaskCommentsListSubmitToApproval = aCommentList.slice()
            } 
        }
    }
    
    return [oTaskCommentsPerType]
}

//const setTaskCommentListToUseBasedOnHighestContextType = async() => {
const setTaskCommentListToUseBasedOnHighestContextType = async(oTaskCommentsPerType,aFinalTaskCommentsList,nHighestContextTypeNr) => {
/*    console.log("setTaskCommentList... aTaskCommentsListType3: ", aTaskCommentsListType3)
    console.log("setTaskCommentList... aTaskCommentsListType2: ", aTaskCommentsListType2)
    console.log("setTaskCommentList... aTaskCommentsListType1: ", aTaskCommentsListType1)  
    console.log("setTaskCommentList... aTaskCommentsListSubmitToApproval: ", aTaskCommentsListSubmitToApproval)  */

    // As the approve type subflows can only be processed in ascending order (f.ex. Approve Type 2 after Approve Type 1),
    // the highest approve type subflow includes all the task comments of previous subflows.
    // The number of the highest approve type subflow nr. is registered in variable nHighestContextTypeNr previously,
    // during traversal of the workflow hierarchy.

    switch (nHighestContextTypeNr) {
        case 3:
            if (oTaskCommentsPerType.aTaskCommentsListType3.length > 0)  aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType3
            else {
                if (oTaskCommentsPerType.aTaskCommentsListType2.length > 0)  aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType2
                else    aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType1     // If context type 2 is empty then take nr. 1
            } 
            break;
        case 2:
            if (oTaskCommentsPerType.aTaskCommentsListType2.length > 0)  aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType2
            else    aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType1     // If context type 2 is empty then take nr. 1
            break;
        case 1:
            if (oTaskCommentsPerType.aTaskCommentsListType1.length > 0)  aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListType1
            else    aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListSubmitToApproval  // If context type 1 is empty then take Submit to approval flow
            break;
        default:
            // Will reach here if there are no type X approval tasks processed yet, but there could be applicant pre-approval tasks
            if (oTaskCommentsPerType.aTaskCommentsListSubmitToApproval.length > 0) {
//                console.log("nHighestContextTypeNr. 0 -> Nr. applicant tasks completed: ", aTaskCommentsListSubmitToApproval.length)
                aFinalTaskCommentsList = oTaskCommentsPerType.aTaskCommentsListSubmitToApproval
            } else {
//                console.log("nHighestContextTypeNr. 0 -> NO completed tasks in the flow.")
            }
            break;
    }    
//    console.log("setTaskCommentList - nHighestContextTypeNr.:", nHighestContextTypeNr)
//    console.log("setTaskCommentList - aFinalTaskCommentsList: ", aFinalTaskCommentsList)

    return [oTaskCommentsPerType,aFinalTaskCommentsList,nHighestContextTypeNr];

}


const removeSystemCommentEntries = async(aFinalTaskCommentsList) => {
    // parse through array and check Comment prefix
    for (let i = aFinalTaskCommentsList.length - 1; i >= 0; i--) {
        if (aFinalTaskCommentsList[i].comment.startsWith("System:")) {
            aFinalTaskCommentsList.splice(i, 1);
        }
    }   
    return aFinalTaskCommentsList
}


const transferWorkflowInstanceExecutionLogsLiveToRawDB = async (req,bpa_api,sWorkflowInstanceId,bDetailedLog,bComparisonTest,nCurrentWFLevel,bLoadRawFromHanaDb,bShowUpdatesInLog,sLoadType,sLoadLoggingId,nWFExecutionLogCount,oApiCallStats) => {

    let response = null
    if (bLoadRawFromHanaDb) {
        response = await loadWorkflowAllExeLogsHANADBJsonData(req,bpa_api,sWorkflowInstanceId) 
        if (response.length === 0) { 
            //LOG.info("transferWorkflowInstanceExecutionLogsLiveToRawDB - WF " + sWorkflowInstanceId + " not found in HANA DB. Skipping transfer.")
            return [nWFExecutionLogCount,oApiCallStats]
        }
    } else {
        // ------ READ from LIVE API ------
        let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/execution-logs";
        [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);
    }

    // ------ WRITE TO DB ------     
    const { WFExecutionLogsRawDB } = cds.entities('bpamon.db') 

    let i = 0;
    while (response[i]) {
        let sExecutionLogId = response[i].id
        let wrappedJson = {
            workflow_id     : sWorkflowInstanceId,
            id              : sExecutionLogId,
            orgRawResponse  : JSON.stringify(response[i])   //response[i]
        }
        if (!bLoadRawFromHanaDb) {
            const resultRaw = await UPSERT.into (WFExecutionLogsRawDB, [wrappedJson])  // const result = 
//            console.log("     UPSERT WFExecutionLogsRawDB " + sWorkflowInstanceId + " - i - " + i + " to Raw DB: ", resultRaw)
        }
        nWFExecutionLogCount++ 

        // compare WF Execution Log BPA API vs HANA DB
        if (bComparisonTest) { // Before comparison of BPA API data with HANA DB data
            const aAPIWfExeLogChecksum = calcChecksumNoJson(JSON.stringify(response[i]))

            const bNoJson = true
            const aHANADBWfExeLogJson = await loadWorkflowExeLogHANADBJsonData(req,bpa_api,sWorkflowInstanceId,sExecutionLogId,bNoJson)
            if (aHANADBWfExeLogJson !== null) {
                const aHANADBWfExeLogChecksum = calcChecksumNoJson(aHANADBWfExeLogJson)

                // Compare checksums: SAP BPA API vs HANA DB
                compareChecksums(nCurrentWFLevel,aAPIWfExeLogChecksum,aHANADBWfExeLogChecksum,true,"WF Exe. log",sWorkflowInstanceId,"",sExecutionLogId,"WFEXELOG")
            }
        }

        i++
    }

    // *** Store normalized data entry in DB
    const { WFExecutionLogsNormDB } = cds.entities('bpamon.db') 
    let k = 0;
    let jsonArray = [];   
    while (response[k]) {     

        if ((typeof response[k].subflow !== "undefined")) {
            response[k].subflowWorkflowInstanceId = response[k].subflow.workflowInstanceId
            response[k].subflowWorkflowDefinitionId = response[k].subflow.workflowDefinitionId    
            response[k].subflowBusinessKey = response[k].subflow.businessKey  
            delete response[k].subflow
        }
        if ((typeof response[k].recipients !== "undefined")) {
            response[k].recipientsTo = response[k].recipients.to
            delete response[k].recipients
        }
        if ((typeof response[k].actionTask !== "undefined")) {
            response[k].actionTaskActionIdentifier = response[k].actionTask.actionIdentifier
            response[k].actionTaskDestination = response[k].actionTask.destination    
            delete response[k].actionTask
        }

        //  error_message, error_errorCode, error_logId,
        if ((typeof response[k].error !== "undefined")) {
            response[k].errorMessage = response[k].error.message
            response[k].errorCode = response[k].error.errorCode
            response[k].errorLogId = response[k].error.logId 
            delete response[k].error
        }

        if ((typeof response[k].ruleService !== "undefined")) {
            response[k].ruleServiceId = response[k].ruleService.id
            response[k].ruleServiceVersion = response[k].ruleService.version
            delete response[k].ruleService
        }

        if ((typeof response[k].changes !== "undefined")) {
            response[k].changes_update = response[k].changes.update
            delete response[k].changes
        }

        jsonArray.push(response[k]);
        jsonArray[k].workflow_id = sWorkflowInstanceId 

        k++;
    }

    try {
        const sResult = await UPSERT.into (WFExecutionLogsNormDB).entries(jsonArray)
        if (bShowUpdatesInLog) { LOG.info("     UPSERT MANY WFExecutionLogsNormDB " + sWorkflowInstanceId + " to NORM DB. ") }    
    } catch (e) {
        // 20250306 INSERT error in ERROR LOG TABLE
        const sErrorMessage = "ERROR at UPSERT MANY WFExecutionLogsNormDB " + sWorkflowInstanceId + " to NORM DB - " + e
        LOG.error(sErrorMessage)
        const sRootWorkflowId = "unknown"
        await storeErrorLoadLogEntry(req,sLoadLoggingId,"ERROR",sErrorMessage,sRootWorkflowId,sWorkflowInstanceId,sLoadType)
    }

    return [nWFExecutionLogCount,oApiCallStats]
}

// *** TASKS component transfers

// transfer single task instance to Raw DB
const transferTaskInstanceLiveToRawDB = async (req,bpa_api,sTaskInstanceId,bDetailedLog) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/"
    const [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats)

    // ------ WRITE TO DB ------ 
    const { TSHeaderRawDB } = cds.entities('bpamon.db') 

    let wrappedJson = {
        id: sTaskInstanceId,
        orgRawResponse: JSON.stringify(response)
    }
    const result = await UPSERT.into (TSHeaderRawDB, [wrappedJson])
    if (bDetailedLog === true) {
        LOG.info("     UPSERT TSHeaderRawDB " + sTaskInstanceId + " to Raw DB: ", result)
    }
    return 0
} 

const transferTaskInstanceContextLiveToRawDB = async (req,bpa_api,sTaskInstanceId, bDetailedLog) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/context"
    const [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats)

    // ------ WRITE TO DB ------
    await cds.connect.to("customBpaMonitor")   
    const { TaskContextRawDB } = cds.entities('bpamon.db') 

    let wrappedJson = {
        id: sTaskInstanceId,
        orgRawResponse: JSON.stringify(response)
    }
    const result = await UPSERT.into (TaskContextRawDB, [wrappedJson])
    if (bDetailedLog === true) {  
        LOG.info("     UPSERT TaskContextRawDB " + sTaskInstanceId + " to Raw DB: ", result)
    }
    return 0
} 

const transferTaskInstanceAttributesLiveToRawDB = async (req,bpa_api,sTaskInstanceId,bDetailedLog) => {
    // ------ READ from LIVE API ------
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/attributes"
    const [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats)

    if (Object.keys(response).length === 0) {  // response empty, dont update anything
        LOG.info("  EMPTY RESPONSE ! - transferTaskInstanceAttributesLiveToRawDB()")
        return 
    } 

    // ------ WRITE TO DB ------
    const srv = await cds.connect.to("customBpaMonitor")   
    const { TaskAttributesRawDB } = cds.entities('bpamon.db') 

    let wrappedJson = {
        id: sTaskInstanceId,
        orgRawResponse: JSON.stringify(response)
    }
    const result = await UPSERT.into (TaskAttributesRawDB, [wrappedJson])
    if (bDetailedLog === true) {
        LOG.info("     UPSERT TaskAttributesRawDB " + sTaskInstanceId + " to Raw DB: ", result)
    }
    return 0
} 


//*****************************************************************************************

// --- WORKFLOWS GET
const getWorkflowInstancesRawLive = async (req,bpa_api) => {
//    console.log("    entered getWorkflowInstancesRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances"
    const response = await callGetBpaApi(req,bpa_api,sPath) 
    return response
}

const getWorkflowSingleInstanceRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId
    const response = await callGetBpaApi(req,bpa_api,sPath)  
    return response
}

const getWorkflowInstanceContextRawLive = async (req,bpa_api,sWorkflowInstanceId) => {
    console.log("    entered getWorkflowInstanceContextRawLive");
    let sPath = "/workflow/rest/v1/workflow-instances/" + sWorkflowInstanceId + "/context"
    const response = await callGetBpaApi(req,bpa_api,sPath)  

//    console.log("getWorkflowInstanceContextRawLive - response: ", response)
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

// --- TASKS GET

const getTaskInstancesRawLive = async (req,bpa_api) => {
    let sPath = "/workflow/rest/v1/task-instances"
    const response = await callGetBpaApi(req,bpa_api,sPath)

    console.log("response: ", response)
    return response
}

const getTaskSingleInstanceRawLive = async (req,bpa_api,sTaskInstanceId) => {
    console.log("    entered getTaskSingleInstanceRawLive");
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId
    const response = await callGetBpaApi(req,bpa_api,sPath)

    console.log("response: ", response)
    return response
}


const getTaskInstanceContextRawLive = async (req,bpa_api,sTaskInstanceId) => {
    console.log("    entered getTaskInstanceContextRawLive");
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/context"
    const response = await callGetBpaApi(req,bpa_api,sPath)

    console.log("response: ", response)
    return response
}

const getTaskInstanceAttributesRawLive = async (req,bpa_api,sTaskInstanceId) => {
    console.log("    entered getTaskInstanceAttributesRawLive");
    let sPath = "/workflow/rest/v1/task-instances/" + sTaskInstanceId + "/attributes"
    const response = await callGetBpaApi(req,bpa_api,sPath)

    console.log("response: ", response)
    return response
}



const test = async (req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,nMaxRetryValue) => {

    console.log("************************************************************************************************************************")     

    // Initialize new error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }

    let nWFHeaderMassTotalCount = 0
    let sWfLevelText = "" 
    if (bRestrictWorkflowLevel) {  sWfLevelText = "WF Levels included: " + nIncludeWFlevels;    } 
    console.log("*** DELTA LOAD WF LOG STARTED - " + " DATE RANGE: " + sStartDate + "-" + sEndDate + " "  + sWfLevelText)
    
    const timestampStart = Date.now()

    //**************************************************************** 
    const aOpenStatus = ["RUNNING","ERRONEOUS","SUSPENDED"]
    const { WFHeaderRawDB } = cds.entities('bpamon.db') 

    console.log("...BEFORE select (DELTA)")
    const sDateTime = sStartDate.substring(0,4) + "-" + sStartDate.substring(4,6) + "-" + sStartDate.substring(6,8) 
        + "T" + sStartDate.substring(8,10) + ":" + sStartDate.substring(10,12) + ":" + sStartDate.substring(12,14) + "000Z"
    console.log(" sDateTime: ", sDateTime)
    
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE 
        result =  await SELECT.from(WFHeaderRawDB) .where ({ 
            status: { in: aOpenStatus}, 
            and: { 
                parentWorkflowId: { '=': null },
                and: { createdInDbAt: { '>=': sDateTime } }
    //                and: { createdInDbAt: { '>=': "2024-06-19T09:59:15.225Z" } }    
            }
        })     
    })
    console.log("result second SELECT: ", result)
    //**************************************************************** 

    console.log("after SELECT")
    let aWorkflowsToUpdate = []
    for (let i = 0; i < result.length; i++) {
        aWorkflowsToUpdate[i] = result[i].id;        
    }

    const timestampEndHANARead = Date.now()
    console.log("*** DELTA - open HANA entries read: " + result.length + " , HANA DB READ TIME: " + (timestampEndHANARead-timestampStart) + " ms")

    // Pass array of WF ID's to new transferWorkflows function
    if (bTransferToDB) {
        // TODO: nWFHeaderMassTotalCount needs to be passed and returned
        await deltaTransferWorkflowsFromList(req,bpa_api,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels,aWorkflowsToUpdate,oApiCallStats)
    }

    const timestampEnd = Date.now()
    const nNumberHttpCallErrors = oApiCallStats.nNumberHttpCallErrors; 
    const nMaxRetriesPerformed = oApiCallStats.nMaxRetriesPerformed;

    console.log("*** DELTA LOAD COMPLETED - TOTAL TIME: " + (timestampEnd-timestampStart) + " ms - DATE RANGE: " + sStartDate + "-" + sEndDate + " - Main WFs: " + aWorkflowsToUpdate.length + " - Total WFs: " + nWFHeaderMassTotalCount + " ***")
    console.log("*** Nr HTTP call errors: " + nNumberHttpCallErrors + " , max retries performed: " + nMaxRetriesPerformed + " , bTransferToDB: " + bTransferToDB)
    console.log(" ")

}

const calcChecksumSingleWorkflowObject = async (req,bpa_api,sBpaWorkflowId,sHanaDbWorkflowId) => {

    LOG.info("***************************************")
    LOG.info("****** Checksum calculation test ******")

    let nMaxRetryValue = 5
    // Initialize error count structure
    let oApiCallStats = {
        nNumberHttpCallErrors: 0,
        nMaxRetriesPerformed: 0,
        nMaxRetryLimit: nMaxRetryValue
    }
    
    // Read WF object from BPA API
    const sPath = "/workflow/rest/v1/workflow-instances/" + sBpaWorkflowId;
    let response = null;
    [response,oApiCallStats] = await callGetBpaApi(req,bpa_api,sPath,oApiCallStats);   

    // Calculate checksum for WF object data form BPA API
    const nAPIWfHeaderChecksum = calcChecksum(response)
    LOG.info("BPA API - Workflow ID: ", sBpaWorkflowId)
    LOG.info("BPA API - Checksum: ", nAPIWfHeaderChecksum)

    // Read and calculate checksum for WF object in HANA DB
    const aHANADBWfHeaderJson = await loadWorkflowHeaderHANADBJsonData(req,bpa_api,sHanaDbWorkflowId)
    const nHANADBWfHeaderChecksum = calcChecksum(aHANADBWfHeaderJson)
    LOG.info("HANA DB - Workflow ID: ", sHanaDbWorkflowId)
    LOG.info("HANA DB - Checksum: ", nHANADBWfHeaderChecksum)
    LOG.info("***************************************")

}


//*************************************************************************************************************
//*************************************************************************************************************

module.exports = cds.service.impl(async function() {
    // Initialize database and seed mock data (only if DB is configured)
    if (process.env.NODE_ENV !== 'production' && cds.db) {
        try {
            console.log('📊 Initializing local SQLite database...');
            const { seedLocalData } = require('./seed-local-data');
            await seedLocalData();
        } catch (error) {
            console.warn('⚠ Database seeding warning:', error.message);
            // Continue even if seeding fails - will use mock data fallback
        }
    } else if (!cds.db) {
        console.log('ℹ In-memory mode - using mock data fallback');
    }

    const bpa_api = await cds.connect.to("API_BPA_WORKFLOW")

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

    this.on('READ', 'TaskInstancesRawLive', async req => {
        return await getTaskInstancesRawLive(req,bpa_api)
      });

    this.on('READ', 'TaskSingleInstanceRawLive', async req => {
        return await getTaskSingleInstanceRawLive(req,bpa_api,"ed6ac5f5-f25a-11ee-b378-eeee0a979ac3")
    });


      this.on('READ', 'TaskInstanceContextRawLive', async req => {
        return await getTaskInstanceContextRawLive(req,bpa_api,"ed6ac5f5-f25a-11ee-b378-eeee0a979ac3")
    });

    // NOTE !!!: NEED TO FIND TASK isntance ID 
    this.on('READ', 'TaskInstanceAttributesRawLive', async req => {
        // ed6ac5f5-f25a-11ee-b378-eeee0a979ac3
        return await getTaskInstanceAttributesRawLive(req,bpa_api,"f369258b-0ead-11ef-a499-eeee0a9946ac")
    });

    // *****************   VIRTUAL Task Header entity **************
    this.on('READ', 'TaskHeaderVirtualNorm', async req => {
        return await getTaskHeaderVirtualNorm(req)
    });

    // *****************   NORMALIZED DB ENTITIES WITH MOCK DATA FALLBACK  *****************

    this.on('READ', 'WorkflowHeaderNormDB', async req => {
        try {
            // Try to read from database first
            return await cds.run(req.query)
        } catch (error) {
            // Fallback to mock data if DB is not available
            console.log('⚠ WorkflowHeaderNormDB read failed, returning mock data');
            const mockWorkflows = [
                {
                    id: '1',
                    definitionId: 'ProcurementProcess',
                    definitionVersion: '1.0.1',
                    subject: 'Purchase Order PO-2024-001',
                    status: 'RUNNING',
                    businessKey: 'PO_2024_001',
                    startedAt: '2024-01-15T09:30:00Z'
                },
                {
                    id: '2',
                    definitionId: 'ApprovalWorkflow',
                    definitionVersion: '2.0.0',
                    subject: 'Expense Report ER-2024-105',
                    status: 'COMPLETED',
                    businessKey: 'ER_2024_105',
                    startedAt: '2024-01-10T14:20:00Z'
                },
                {
                    id: '3',
                    definitionId: 'OnboardingProcess',
                    definitionVersion: '1.5.2',
                    subject: 'Employee Onboarding - John Smith',
                    status: 'RUNNING',
                    businessKey: 'EMP_2024_1001',
                    startedAt: '2024-01-20T08:00:00Z'
                },
                {
                    id: '4',
                    definitionId: 'LeaveApproval',
                    definitionVersion: '3.1.0',
                    subject: 'Leave Request - Q3 Vacation',
                    status: 'COMPLETED',
                    businessKey: 'LEAVE_2024_456',
                    startedAt: '2024-01-05T10:15:00Z'
                },
                {
                    id: '5',
                    definitionId: 'InvoiceProcessing',
                    definitionVersion: '2.2.1',
                    subject: 'Invoice INV-2024-0892 Processing',
                    status: 'RUNNING',
                    businessKey: 'INV_2024_892',
                    startedAt: '2024-01-18T11:45:00Z'
                }
            ];
            return req.reply(mockWorkflows);
        }
    });

    this.on('READ', 'TaskHeaderNormDB', async req => {
        try {
            return await cds.run(req.query)
        } catch (error) {
            console.log('⚠ TaskHeaderNormDB read failed, returning mock data');
            const mockTasks = [
                {
                    id: 'task-001',
                    subject: 'PO Form Submission',
                    status: 'READY',
                    processor: 'David',
                    workflowInstanceId: '1',
                    createdAt: '2024-01-15T09:35:00Z',
                    dueDate: '2024-01-17T17:00:00Z'
                },
                {
                    id: 'task-002',
                    subject: 'Expense Approval',
                    status: 'COMPLETED',
                    processor: 'Sarah',
                    workflowInstanceId: '2',
                    createdAt: '2024-01-10T14:25:00Z',
                    dueDate: '2024-01-15T17:00:00Z'
                },
                {
                    id: 'task-003',
                    subject: 'Employee Information Form',
                    status: 'IN_PROGRESS',
                    processor: 'Alice',
                    workflowInstanceId: '3',
                    createdAt: '2024-01-20T08:05:00Z',
                    dueDate: '2024-01-22T17:00:00Z'
                },
                {
                    id: 'task-004',
                    subject: 'HR Approval',
                    status: 'READY',
                    processor: 'Maria',
                    workflowInstanceId: '3',
                    createdAt: '2024-01-20T10:00:00Z',
                    dueDate: '2024-01-24T17:00:00Z'
                },
                {
                    id: 'task-005',
                    subject: 'Invoice Details Form',
                    status: 'IN_PROGRESS',
                    processor: 'Kevin',
                    workflowInstanceId: '5',
                    createdAt: '2024-01-18T12:00:00Z',
                    dueDate: '2024-01-20T17:00:00Z'
                }
            ];
            return req.reply(mockTasks);
        }
    })    

    this.on('READ', 'TaskHeaderVirtualNorm2', async req => {
        try {
            const result = await getTaskHeaderVirtualNorm2(req)
            console.log(`✅ getTaskHeaderVirtualNorm2 returned ${result.length} records`)
            return result
        } catch (error) {
            // Fallback to mock data if DB is not available
            console.log('⚠ getTaskHeaderVirtualNorm2 failed:', error.message);
            console.log('📊 Returning mock data with proper businessArea codes');
            const mockTasks = [
                {
                    id: 'T001',
                    taskSubject: 'PO Form Submission',
                    taskStatus: 'READY',
                    taskProcessor: 'David',
                    workflowSubject: 'Purchase Order PO-2024-001',
                    taskCreatedAt: '2024-06-19T09:35:00Z',
                    taskDueDate: '2024-06-20T17:00:00Z',
                    businessArea: 'SD',
                    taskResultText: 'Pending'
                },
                {
                    id: 'T002',
                    taskSubject: 'Expense Approval',
                    taskStatus: 'COMPLETED',
                    taskProcessor: 'Sarah',
                    workflowSubject: 'Expense Report ER-2024-105',
                    taskCreatedAt: '2024-06-18T14:25:00Z',
                    taskDueDate: '2024-06-18T17:00:00Z',
                    businessArea: 'FI',
                    taskResultText: 'Approved'
                },
                {
                    id: 'T003',
                    taskSubject: 'Employee Information Form',
                    taskStatus: 'READY',
                    taskProcessor: 'Alice',
                    workflowSubject: 'Employee Onboarding - John Smith',
                    taskCreatedAt: '2024-06-17T08:05:00Z',
                    taskDueDate: '2024-06-17T17:00:00Z',
                    businessArea: 'MM',
                    taskResultText: 'Pending'
                },
                {
                    id: 'T004',
                    taskSubject: 'HR Approval',
                    taskStatus: 'READY',
                    taskProcessor: 'Maria',
                    workflowSubject: 'Leave Request - Q3 Vacation',
                    taskCreatedAt: '2024-06-16T10:00:00Z',
                    taskDueDate: '2024-06-16T17:00:00Z',
                    businessArea: 'FI',
                    taskResultText: 'Pending'
                },
                {
                    id: 'T005',
                    taskSubject: 'Invoice Details Form',
                    taskStatus: 'READY',
                    taskProcessor: 'Kevin',
                    workflowSubject: 'Invoice INV-2024-0892 Processing',
                    taskCreatedAt: '2024-06-15T12:00:00Z',
                    taskDueDate: '2024-06-15T17:00:00Z',
                    businessArea: 'MM',
                    taskResultText: 'Pending'
                }
            ];
            return req.reply(mockTasks);
        }
    });

    // *****************   TRANSFER METHODS TO RAW DB  *****************

    // --- WORKFLOW
    this.on('transferWorkflowInstanceBpaToHanaDB', async(req)=>{   
        let sBpaWorkflowId = req.data.bpaWorkflowId
        let sRootWorkflowId = req.data.rootWorkflowId
        await transferWorkflowInstanceLiveToRawDB(req,bpa_api,sBpaWorkflowId,sRootWorkflowId,"",false,false)   
        const sOutput = "Workflow object " + sBpaWorkflowId + " read from BPA and stored in HANA DB" 
        LOG.info(sOutput)
        return sOutput
    });

    this.on('transferWorkflowInstanceContextLiveToRawDB', async(req)=>{

        let sSubWorkflowId = req.data.subWorkflowId

        return await transferWorkflowInstanceContextLiveToRawDB(req,bpa_api,sSubWorkflowId)

//        fe42d9da-b3ae-11ef-a816-eeee0a863410
    });
    
    this.on('transferWorkflowInstanceAttributesLiveToRawDB', async(req)=>{
//        return await transferWorkflowInstanceAttributesLiveToDB(req,bpa_api,"f132e47b-0ead-11ef-a499-eeee0a9946ac")
        // har flere rækker med attributes
        return await transferWorkflowInstanceAttributesLiveToRawDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
    });
    
    this.on('transferWorkflowInstanceExecutionLogsLiveToRawDB', async(req)=>{
        //sWorkflowInstanceId,bDetailedLog,bComparisonTest
//        '3a30c12a-1e08-11ef-aa5e-eeee0a9e00ba'

        await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,"3a30c12a-1e08-11ef-aa5e-eeee0a9e00ba",false,true)
//        return await transferWorkflowInstanceExecutionLogsLiveToRawDB(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6")
        
    });

    // --- TASK
    this.on('transferTaskInstanceLiveToRawDB', async(req)=>{   
        return await transferTaskInstanceLiveToRawDB(req,bpa_api,"f369258b-0ead-11ef-a499-eeee0a9946ac")
    });

    this.on('transferTaskInstanceContextLiveToRawDB', async(req)=>{   
        return await transferTaskInstanceContextLiveToRawDB(req,bpa_api,"f369258b-0ead-11ef-a499-eeee0a9946ac")
    });
    
    this.on('transferTaskInstanceAttributesLiveToRawDB', async(req)=>{   
        return await transferTaskInstanceAttributesLiveToRawDB(req,bpa_api,"f369258b-0ead-11ef-a499-eeee0a9946ac")
    });

    // *****************   NORMALIZED METHODS TO NORMALIZED DB   *****************

    this.on('transferWorkflowHeaderLiveToNormDB', async(req)=>{
        let sMainWorkflowId = req.data.mainWorkflowId
        return await transferWorkflowHeaderLiveToNormDB(req,bpa_api,sMainWorkflowId)
    });

    this.on('transferWorkflowAttributesLiveToNormDB', async(req)=>{
        // har flere rækker med attributes
        let sMainWorkflowId = req.data.mainWorkflowId        
        return await transferWorkflowAttributesLiveToNormDB(req,bpa_api,sMainWorkflowId)
    });

    this.on('transferWorkflowExecutionLogsLiveToNormDB', async(req)=>{
        let sMainWorkflowId = req.data.mainWorkflowId
        return await transferWorkflowExecutionLogsLiveToNormDB(req,bpa_api,sMainWorkflowId)
    });

    this.on('transferTaskHeaderLiveToNormDB', async(req)=>{
        let sTaskInstanceId = req.data.taskInstanceId
        return await transferTaskHeaderLiveToNormDB(req,bpa_api,sTaskInstanceId)
    });


    // ********************************************************************************************
    // ********************************************************************************************
    // *****************   MAIN LOAD METHODS   *****************

    // INITIAL LOAD - WF one by one with traversal through child objects
    this.on('initLoadBPALogDataForDateRange', async(req) => {
        let bDetailedLog = false //req.data.detailedLog  - Deactivated for now
        let bShowUpdatesInLog = false
        if (req.data.showUpdatesInLog) { bShowUpdatesInLog = true }

        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 
        let sWFLevelLimitText = ""; let sMaxRetryValue = "";

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        if (nIncludeWFlevels === null) {
            sWFLevelLimitText = "WF level limit not passed. Using default 3."
            nIncludeWFlevels = 3
        } else {
            sWFLevelLimitText = "WF level limit set to value from API call: " + nIncludeWFlevels
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            sMaxRetryValue = "Max retry value not passed. Using default 5."            
            nMaxRetryValue = 5
        } else {
            sMaxRetryValue = "Max retry value set to value from API call: " + nMaxRetryValue               
        }
        LOG.info("initLoadBPALogDataForDateRange - " + sWFLevelLimitText + " - " + sMaxRetryValue)

        initLoadBPALogDataForDateRange(req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue)
        return "Initial Load process for extraction of BPA logs started"
    }); 


    // DELTA LOAD - WF one by one with traversal through child objects
    this.on('deltaLoadBPALogData', async(req) => {
        const bDetailedLog = false

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        if (nIncludeWFlevels === null) {
            LOG.info("deltaLoadBPALogData - WF level limit not passed in API. Setting to default 3.")
            nIncludeWFlevels = 3
        } else {
            LOG.info("deltaLoadBPALogData - WF level limit set to value from API call: ", nIncludeWFlevels)
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            LOG.info("deltaLoadBPALogData - max retry value not passed in API. Setting to default 5.")
            nMaxRetryValue = 5
        } else {
            LOG.info("deltaLoadBPALogData - max retry value set to value from API call: ", nMaxRetryValue)
        }

        deltaAndNewWfLoadBPALogData(req,bpa_api,bDetailedLog,nIncludeWFlevels,nMaxRetryValue)
        return "Delta process for extraction of BPA logs started"
    });

    this.on('deltaLoadSingleWorkflow', async(req) => {

        // TODO: REMOVE
/*        const { headers: h } = req
        const id = h['x-correlation-id'] || h['x-correlationid']
          || h['x-request-id'] || h['x-vcap-request-id']
          || uuid()
        if (!cds.context) cds.context = { id }
        req.headers['x-correlation-id'] = cds.context.id
*/
//console.log(id + " ---> is the correlation id ")

        let bShowUpdatesInLog = false
        if (req.data.showUpdatesInLog) { bShowUpdatesInLog = true }

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        let sWFLevelLimitText = ""; let sMaxRetryValue = "";

        if (nIncludeWFlevels === null) {
            sWFLevelLimitText = "WF level limit not passed. Using default 3."
            nIncludeWFlevels = 3
        } else {
            sWFLevelLimitText = "WF level limit set to value from API call: " + nIncludeWFlevels
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            sMaxRetryValue = "Max retry value not passed. Using default 5."
            nMaxRetryValue = 5
        } else {
            sMaxRetryValue = "Max retry value set to value from API call: " + nMaxRetryValue           
        }
        LOG.info("deltaLoadSingleWorkflow - " + sWFLevelLimitText + " - " + sMaxRetryValue)

        let sSubWorkflowId = req.data.subWorkflowId

        deltaLoadSingleWorkflow(req,bpa_api,sSubWorkflowId,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue)                
        return "Delta process for single workflow started. Input sub WF: " + sSubWorkflowId + ". API: deltaLoadSingleWorkflow"

    });


    this.on('deltaLoadStoppedAndResumedWFs', async(req) => {

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            LOG.info("deltaLoadStoppedAndResumedWFs - max retry value not passed in API. Setting to default 5.")
            nMaxRetryValue = 5
        } else {
            LOG.info("deltaLoadStoppedAndResumedWFs - max retry value set to value from API call: ", nMaxRetryValue)
        }

        deltaLoadStoppedAndResumedWFs(req,bpa_api,nMaxRetryValue)
        return "Delta process for STOPPED/RESUMED workflows started"
    });


    // ********************************************************************************************
    // ********************************************************************************************
    // *** HANA DB RAW TO HANA DB NORM mapping

    // INITIAL LOAD - WF one by one with traversal through child objects
    this.on('initLoadRawLogsFromHanaDbToNormForDateRange', async(req) => {
        let bDetailedLog = false //req.data.detailedLog  - Deactivated for now
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        if (nIncludeWFlevels === null) {
            LOG.info("initLoadRawLogsFromHanaDbToNormForDateRange - WF level limit not passed in API. Setting to default 3.")
            nIncludeWFlevels = 3
        } else {
            LOG.info("initLoadRawLogsFromHanaDbToNormForDateRange - WF level limit set to value from API call: ", nIncludeWFlevels)
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            LOG.info("initLoadRawLogsFromHanaDbToNormForDateRange - max retry value not passed in API. Setting to default 5.")
            nMaxRetryValue = 5
        } else {
            LOG.info("initLoadRawLogsFromHanaDbToNormForDateRange - max retry value set to value from API call: ", nMaxRetryValue)
        }

        initLoadRawLogsFromHanaDbToNormForDateRange(req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,nMaxRetryValue)
        return "Initial Load process for mapping RAW HANA DB logs into NORM tables started"
    }); 

    this.on('transferSingleWfHanaDbRawToNorm', async(req) => {
        let sHanaDbWorkflowId = req.data.hanaDbWorkflowId
        LOG.info("transferSingleWfHanaDbRawToNorm started for WF id: ", sHanaDbWorkflowId)
        transferSingleWfHanaDbRawToNorm(req,bpa_api,sHanaDbWorkflowId)

    });

    // ********************************************************************************************
    // ************ UNIT TEST - TEST CASES ***************

    this.on('calcChecksumSingleWorkflowObject', async(req)=>{
        let sBpaWorkflowId = req.data.bpaWorkflowId
        let sHanaDbWorkflowId = req.data.hanaDbWorkflowId
    
        calcChecksumSingleWorkflowObject(req,bpa_api,sBpaWorkflowId,sHanaDbWorkflowId)

        return "Checksum test for single workflow object - (BPA API data compared to HANA DB data) started"
    });

    this.on('initLoadBPALogDataSingleMainWorkflowTest', async(req)=>{
        let sMainWorkflowId = req.data.mainWorkflowId
        let bDetailedLog = false /// req.data.detailedLog - deactivated for now

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        if (nIncludeWFlevels === null) {
            LOG.info("initLoadBPALogDataSingleMainWorkflowTest - WF level limit not passed in API. Setting to default 3.")
            nIncludeWFlevels = 3
        } else {
            LOG.info("initLoadBPALogDataSingleMainWorkflowTest - WF level limit set to value from API call: ", nIncludeWFlevels)
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            LOG.info("initLoadBPALogDataSingleMainWorkflowTest - max retry value not passed in API. Setting to default 5.")
            nMaxRetryValue = 5
        } else {
            LOG.info("initLoadBPALogDataSingleMainWorkflowTest - max retry value set to value from API call: ", nMaxRetryValue)
        }

        initLoadBPALogDataSingleMainWorkflowTest(req,bpa_api,sMainWorkflowId,bDetailedLog,nIncludeWFlevels)

        return "Checksum test for single workflow hierarchy extraction of BPA logs started"
    });

    // testing error log creation for INITIAL LOAD in table LoadLogDetails
    this.on('testErrorLogInitialLoad', async(req)=>{
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 

        const bDetailedLog = false
        const nIncludeWFlevels = 3
        const nMaxRetryValue = 5

        testErrorLogInitialLoad(req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,false,nMaxRetryValue)                

        return "testErrorLogInitialLoad process started. API: testErrorLogInitialLoad()"   
    });    

    // testing error log creation for DELTA LOAD in table LoadLogDetails
    this.on('testErrorLogDeltaLoad', async(req)=>{

        let bShowUpdatesInLog = false
        if (req.data.showUpdatesInLog) { bShowUpdatesInLog = true }

        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 
        let sWFLevelLimitText = ""; let sMaxRetryValue = "";

        if (nIncludeWFlevels === null) {
            sWFLevelLimitText = "WF level limit not passed. Using default 3."
            nIncludeWFlevels = 3
        } else {
            sWFLevelLimitText = "WF level limit set to value from API call: " + nIncludeWFlevels
        }

        let nMaxRetryValue = req.data.maxRetryValue
        if (nMaxRetryValue === null) {
            sMaxRetryValue = "Max retry value not passed. Using default 5."
            nMaxRetryValue = 5
        } else {
            sMaxRetryValue = "Max retry value set to value from API call: " + nMaxRetryValue           
        }
        LOG.info("deltaLoadSingleWorkflow - " + sWFLevelLimitText + " - " + sMaxRetryValue)

        let sSubWorkflowId = req.data.subWorkflowId

        testErrorLogDeltaLoad(req,bpa_api,sSubWorkflowId,nIncludeWFlevels,bShowUpdatesInLog,nMaxRetryValue)                

        return "testErrorLogDeltaLoad process started. API: testErrorLogDeltaLoad()"   
    });    

    // testing max retry call API functionality
    this.on('testMaxRetryCallApi', async(req)=>{
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 

        const bDetailedLog = false
        const nIncludeWFlevels = 3
        const nMaxRetryValue = 5

        testMaxRetryCallApi(req,bpa_api,sStartDate,sEndDate,bDetailedLog,nIncludeWFlevels,false,nMaxRetryValue)                

        return "testMaxRetryCallApi process started. API: testMaxRetryCallApi()"   
    });    

    // *********************************************************

    this.on('initLoadBPALogDataForDateRangeWithTest', async(req)=>{
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 
        let bDetailedLog = false // req.data.detailedLog - deactivated for now

        initLoadBPALogDataForDateRangeWithTest(req,bpa_api,sStartDate,sEndDate,bDetailedLog)
    });
    // *********************************************************


    this.on('deltaLoadBPALogDataForDateRange', async(req) => {
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 
        let bDetailedLog = req.data.detailedLog
        let nMaxRetryValue = 5
        
        deltaLoadBPALogDataForDateRange(req,bpa_api,sStartDate,sEndDate,bDetailedLog,nMaxRetryValue)
        return "Delta process for extraction of BPA logs started"
    });

    this.on('transferAllOpenMainWfInDBDateRange', async(req) => {
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 

        let bTransferToDB = req.data.transferToDB
        let bDetailedLog = req.data.detailedLog
        let bRestrictWorkflowLevel = req.data.restrictWorkflowLevel
        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 

        transferAllOpenMainWfInDBForDateRange(req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels) 
//        await transferAllOpenMainWfInDBForDateRange(req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels) 
    });

  
    this.on('transferMainWorkflowsForDateRange', async(req) => {
        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 
        let bExcludeCompletedCancelled = req.data.excludeCompletedCancelled

        let bTransferToDB = req.data.transferToDB
        let bDetailedLog = req.data.detailedLog
        let bRestrictWorkflowLevel = req.data.restrictWorkflowLevel
        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 

        transferMainWorkflowsForDateRange(req,bpa_api,sStartDate,sEndDate,bExcludeCompletedCancelled,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels) 
    });

    this.on('transferWorkflowInstanceAllArtifacts', async(req) => {
       let sMainWorkflowId = req.data.mainWorkflowId
       let bRestrictWorkflowLevel = req.data.restrictWorkflowLevel
       let bDetailedLog = req.data.detailedLog
       let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 

       LOG.info("-----------------------------------------------------------------------------------------")
       LOG.info(" MAIN START - detailedLog: ", bDetailedLog)
       LOG.info(" MAIN START - bRestrictWorkflowLevel: ", bRestrictWorkflowLevel)
       LOG.info(" MAIN START - include Workflow levels: ", nIncludeWFlevels)

       LOG.info("ACTION HANDLER - transferWorkflowInstanceAllArtifacts(), sMainWorkflowId: ", sMainWorkflowId);
       transferWorkflowInstanceAllArtifacts(req,bpa_api,sMainWorkflowId,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels) // MAIN WF, Kaspers BIG approval flow "businessKey": "SD_0062875376"
    });


    // *** Helper methods ***
    this.on('recursiveFindAndTransferWFChildren', async(req)=>{
        recursiveFindAndTransferWFChildren(req,bpa_api,"9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6",0)     
    });

    this.on('transferTasksForWorklowInstance', async(req)=>{
        transferTasksForWorklowInstance(req,bpa_api,"a29af7a1-fbf8-11ee-886f-eeee0a9620a6")
    });
    
//************************************************************* 

    /**
     * Event handler for 'getInfo' pool information function
     */
    this.on("getDbPoolInfo", async (req) => {

        console.log("entered this.on getDbPoolInfo")

        await getDbPoolStatsInfo(req);

/*      // Only execute if database is HANA
      if (cds.env.requires.db.kind == "hana") {
        // Create a transaction bracket
        let tx = db.tx();

        // Execute a dummy query - you must run a query to get the connection pool info!
        await tx.run("SELECT * FROM DUMMY");

        // Get reference to connection pool
        const pool = tx.dbc._pool;

        //
        const allocatedResources = [];

        pool._allObjects instanceof Set &&
          pool._allObjects.forEach((resource) => {
            resource.state === "ALLOCATED" && allocatedResources.push(resource);
          });

        const { available, borrowed, size, pending, min, max } = pool;

        const poolStats = {
          level: "info",
          message: "generic pool statistics",
          technicalInformation: {
            available,
            borrowed,
            size,
            pending,
            min,
            max,
            allocatedResources: allocatedResources.map((resource) => {
              let connectionId = null;
              if (
                resource.obj &&
                resource.obj._connection &&
                resource.obj._connection.connectOptions
              ) {
                connectionId =
                  resource.obj._connection.connectOptions.connectionId;
              }
              return {
                connectionId,
                creationTime: new Date(resource.creationTime).toISOString(),
                lastBorrowTime: new Date(resource.lastBorrowTime).toISOString(),
                lastIdleTime: new Date(resource.lastIdleTime).toISOString(),
                lastReturnTime: new Date(resource.lastReturnTime).toISOString(),
              };
            }),
          },
          fieldValues: { quantity: borrowed },
        };
        await tx.commit();
        return poolStats;
      } else {
        await tx.rollback();
        return (
          "Connection pool info not supported for db type " +
          cds.env.requires.db.kind
        );
      }

*/

    });




    // TODO: MOVE THIS to a test code file !!!
    // ****************** MISC TESTS ****************

    this.on('userInfo', req => {
        const user = {
            id : req.user.id,
            tenant : req.tenant,
            _roles: req.user._roles,
            attr : req.user.attr
        }

        console.log("user info: ", user)
        return user;
    });

    // customUserInfo
    this.on('READ','CustomUserInfo', req => {
        const user = {
            id : req.user.id,
            tenant : req.tenant,
            _roles: req.user._roles,
            attr : req.user.attr
        }

        console.log("CustomUserInfo entity: ", user)
        console.log("CustomUserInfo entity req.user: ", req.user)
        return req.user;
//        return user;
    });


    this.on('testExecutionLogChecksum', async(req)=>{
        let sMainWorkflowId = "" // req.data.mainWorkflowId
        let bDetailedLog = false /// req.data.detailedLog - deactivated for now

        testExecutionLogChecksum(req,bpa_api,sMainWorkflowId,bDetailedLog)
    });


    this.on('testTransferToHanaSingleObjects', async(req)=>{
//        return await testTransferToHanaSingleObjects(req,bpa_api)
        testTransferToHanaSingleObjects(req,bpa_api)
    });

    // test open Type
    this.on('testOpenType', async(req)=>{
        console.log("...  ACTION testOpenType() ...");        
        req.data["AdditionalField"] = "AdditionalFieldValue";
        return req.data;
    });


    this.on('testAsync', async()=>{
        console.log("ACTION testAsync() - BEFORE sleep...");        
//        await sleep(3000);
        sleep(3000);
        console.log("ACTION testAsync() - AFTER sleep...");        
        return 0;
    });
    

    this.on('testAsyncSelectNoPromise', async(req)=>{

        let sStartDate = req.data.startDate
        let sEndDate = req.data.endDate 
    
        let bTransferToDB = req.data.transferToDB
        let bDetailedLog = req.data.detailedLog
        let bRestrictWorkflowLevel = req.data.restrictWorkflowLevel
        let nIncludeWFlevels = req.data.numberOfWorkflowLevels  // level 1 only transfers Main WF, and no children workflows 

        test(req,bpa_api,sStartDate,sEndDate,bTransferToDB,bDetailedLog,bRestrictWorkflowLevel,nIncludeWFlevels)
    });


    this.on('testAsyncSelectWithPromise', async(req)=>{
        const aOpenStatus = ["RUNNING","ERRONEOUS","SUSPENDED"]
        const { WFHeaderRawDB } = cds.entities('bpamon.db') 

            const resultTest = await cds.transaction(req).run(
//                SELECT.from(Books).where({ author_ID: author.ID })
                SELECT.from(WFHeaderRawDB) .where ({ 
                    status: { in: aOpenStatus}, 
                    and: { 
                        parentWorkflowId: { '=': null },
//                        and: { createdInDbAt: { '>=': sDateTime } }
                        and: { createdInDbAt: { '>=': "2024-06-19T09:59:15.225Z" } }    
                    }
                })     
            )
            console.log("testAsyncSelectWITHPromise: ", resultTest)

/*        let result =  await SELECT.from(WFHeaderRawDB) .where ({ 
            status: { in: aOpenStatus}, 
            and: { 
                parentWorkflowId: { '=': null },
                and: { createdInDbAt: { '>=': "2024-06-19T09:59:15.225Z" } }    
            }
        })  */   
    });

/*    srv.after('READ', 'Authors', (authors, req) => {
        return Promise.all(authors.map(async author => {
          const publications = await cds.transaction(req).run(
            SELECT.from(Books).where({ author_ID: author.ID })
          )
          author.numberOfBooks = publications.length
        }));
      });  */
  
  function sleep(ms) {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });

  }

}) // module.epxorts - END




