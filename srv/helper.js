

const callGetBpaApi = async (req,bpa_api,sPath) => {

    try {
        const timestampBefore = Date.now()
        const response = await bpa_api.send({
            method: "GET",
            path: sPath,      //        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
            headers: {
                "DataServiceVersion": "2.0",
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
        })
        const timestampAfter = Date.now()
    //    console.log((timestampAfter-timestampBefore) + " time(ms) *** callGetBpaApi path: " + sPath)
        return response
    } catch (error) {
        console.log("!!!!!!!!!!!!!!")
        console.log(" ERROR CATCHED:", error)
        console.log("!!!!!!!!!!!!!!")
        return 1
    }

}

module.exports = {
    callGetBpaApi
}
