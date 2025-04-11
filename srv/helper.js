// *******************************************************************************
// Helper implementation file - helper.js
// Currently covers:
// - implementation of direct BPA API calls with error handling and retry logic
// - implementation of Error log storge in HANA DB log table
// *******************************************************************************

const LOG = cds.log('bpamoncap'); // use custom logger

// calc number of HTTP errors here and provide getter 
//let nNumberHttpCallErrors = 0
//let nMaxRetriesPerformed = 0
//let nMaxRetries = 5         // default value
let nGlobalLogCounterLocalHandled = 1


const callGetBpaApi = async (req,bpa_api,sPath,oApiCallStats) => {

    const nWaitUntilRetry = 3000 // wait 3 sec. until next retry

    let response = null;
    [response,oApiCallStats] = await callGetBpaApiInner(req,bpa_api,sPath,oApiCallStats);

    if (response === 0) {  // -> ERROR?
        let bStillError = true
        let nRetry = 1  
        
//        while ( (bStillError) && ( nRetry <= nMaxRetries ) ) {
        while ( (bStillError) && ( nRetry <= oApiCallStats.nMaxRetryLimit ) ) {
            console.log("!!! RETRY nr. " + nRetry + "/" + oApiCallStats.nMaxRetryLimit) // + " Still error?: " + bStillError)
            console.log("!!!   retrying call: ", sPath)
            await sleep(nWaitUntilRetry);

            [response,oApiCallStats] = await callGetBpaApiInner(req,bpa_api,sPath,oApiCallStats)
            if (response !== 0) { 
                bStillError = false 
            } // exit loop
            if (nRetry > oApiCallStats.nMaxRetriesPerformed) { oApiCallStats.nMaxRetriesPerformed = nRetry }
            nRetry++
        }        
    } 

    return [response,oApiCallStats]
}

const callGetBpaApiInner = async (req,bpa_api,sPath,oApiCallStats) => {

    try {
        const response = await bpa_api.send({
            method: "GET",
            path: sPath,      //        example path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
            headers: {
                "DataServiceVersion": "2.0",
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
        })
        return [response,oApiCallStats]

    } catch (error) {
        console.log("!!!!!!!!!!!!!!!!!!")
        console.log("!!! ERROR CATCHED: ",error)
        console.log("!!!   call that failed: ",sPath)
//        nNumberHttpCallErrors++
        oApiCallStats.nNumberHttpCallErrors++
        return [0,oApiCallStats]
    }
}

/* const getNrHttpErrors = async () => {
    return [nNumberHttpCallErrors, nMaxRetriesPerformed]
} */

/* const resetErrorAndRetryCounters = async () => {
    nNumberHttpCallErrors = 0
    nMaxRetriesPerformed = 0
} */

/* const setMaxRetryValue = async (nMaxRetriesToBe) => {
    nMaxRetries = nMaxRetriesToBe
} */

/* async function init() {
    console.log(1);
    await sleep(1000);
    console.log(2);
  } */
  
  function sleep(ms) {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

const resetLogErrorCounter = async () => {
    nGlobalLogCounterLocalHandled = 1
}

const storeErrorLoadLogEntry = async (req,sLoadLoggingId,sLogLevel,sLogComment,sRootWorkflowId,sCurrentWorkflowId,sLoadType) => {

    const currentDate = new Date();
    const sCreatedInDbAtTimestamp = currentDate.getTime();

    let wrappedJson = null

    if (sLoadType === "D") { // Delta load error entry
        wrappedJson = {
            loadLoggingId       : null,           // reference to LoadLogging table entry
            createdInDbAt       : sCreatedInDbAtTimestamp,  // log entry creation time 
            counter             : 1,   
            loadType            : sLoadType,
            logLevel            : sLogLevel,
            logComment          : sLogComment,
            rootWorkflowId      : sRootWorkflowId,
            currentWorkflowId   : sCurrentWorkflowId
        }
    } else {
        wrappedJson = {
            loadLoggingId       : sLoadLoggingId,           // reference to LoadLogging table entry
            createdInDbAt       : sCreatedInDbAtTimestamp,  // log entry creation time 
            counter             : nGlobalLogCounterLocalHandled,   
            loadType            : sLoadType,
            logLevel            : sLogLevel,
            logComment          : sLogComment,
            rootWorkflowId      : sRootWorkflowId,
            currentWorkflowId   : sCurrentWorkflowId
        }
    }

    const { LoadLogDetails } = cds.entities('bpamon.db') 
    try {
        const result = await INSERT.into (LoadLogDetails, [wrappedJson])  
        if (sLoadType === "I") nGlobalLogCounterLocalHandled++
    } catch (e) {
        LOG.error("ERROR INSERT.into LoadLogDetails table - " + e)
    }
    console.log(" storeErrorLoadLogEntry - " + sLoadType + " - nGlobalLogCounterLocalHandled: " + nGlobalLogCounterLocalHandled)
}


module.exports = {
//    callGetBpaApi, getNrHttpErrors, resetErrorAndRetryCounters, setMaxRetryValue, storeErrorLoadLogEntry, resetLogErrorCounter
    callGetBpaApi, storeErrorLoadLogEntry, resetLogErrorCounter
}
