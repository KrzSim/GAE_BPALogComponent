

const callGetBpaApi = async (req,bpa_api,sPath) => {

    const response = await bpa_api.send({
        method: "GET",
        path: sPath,      //        path: `/workflow/rest/v1/workflow-instances/f132e47b-0ead-11ef-a499-eeee0a9946ac/context`,
        headers: {
            "DataServiceVersion": "2.0",
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
    })

    return response
}

module.exports = {
    callGetBpaApi
}
