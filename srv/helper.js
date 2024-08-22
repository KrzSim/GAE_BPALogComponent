// calc number of HTTP errors here and provide getter 
let nNumberHttpCallErrors = 0
let nMaxRetriesPerformed = 0
let nMaxRetries = 5         // default value
console.log("nMaxRetries is initially set to default: ", nMaxRetries)


const callGetBpaApi = async (req,bpa_api,sPath) => {

    const nWaitUntilRetry = 3000

    let response = await callGetBpaApiInner(req,bpa_api,sPath)

    if (response === 0) {  // -> ERROR?
        let bStillError = true
        let nRetry = 1  
        
        while ( (bStillError) && ( nRetry <= nMaxRetries ) ) {
            console.log("!!! RETRY nr. " + nRetry + "/" + nMaxRetries) // + " Still error?: " + bStillError)
            console.log("!!!   retrying call: ", sPath)
            await sleep(nWaitUntilRetry);

            response = await callGetBpaApiInner(req,bpa_api,sPath)
            if (response !== 0) { 
                bStillError = false 
            } // exit loop
            if (nRetry > nMaxRetriesPerformed) { nMaxRetriesPerformed = nRetry }
            nRetry++
        }        
    } 

    return response
}

const callGetBpaApiInner = async (req,bpa_api,sPath) => {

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
        return response

    } catch (error) {
        console.log("!!!!!!!!!!!!!!!!!!")
        console.log("!!! ERROR CATCHED: ",error)
        console.log("!!!   call that failed: ",sPath)
        nNumberHttpCallErrors++
        return 0
    }
}

const getNrHttpErrors = async () => {
    return [nNumberHttpCallErrors, nMaxRetriesPerformed]
}

const resetErrorAndRetryCounters = async () => {
    nNumberHttpCallErrors = 0
    nMaxRetriesPerformed = 0
    console.log("resetErrorAndRetryCounters - cleared")
}

const setMaxRetryValue = async (nMaxRetriesToBe) => {
    nMaxRetries = nMaxRetriesToBe
    console.log("setMaxRetryValue - nMaxRetries set to: ", nMaxRetries)
}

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

module.exports = {
    callGetBpaApi, getNrHttpErrors, resetErrorAndRetryCounters, setMaxRetryValue
}
