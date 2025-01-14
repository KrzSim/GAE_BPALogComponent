
const getTaskHeaderVirtualNorm = async(req) => {
    console.log("... entered getTaskHeaderVirtualNorm")

    const { TSHeaderNormDB, WFHeaderNormDB } = cds.entities('bpamon.db') 
    let aTemp = []
    let resultTaskHeader = null
    await cds.tx (async ()=>{       
        resultTaskHeader =  await SELECT.from(TSHeaderNormDB) 
/*        .where ({       
    definitionId: { '=': "eu10.nn-dev-logistics.nn4014globalapprovalengine1.processLogicSubmitApprovalToSAPERP"}, 
            and: { 
                rootInstanceId: { '=': sRootWorkflowId }
            }
        })  */
    }) 

    // *** BEGIN
    console.log(" getTaskHeaderVirtualNorm - resultTaskHeader: ", resultTaskHeader)

    await resultTaskHeader.forEach( async element => {
        let oElement = {
            "task": "",
            "taskResultText" : "" 
        }
        oElement.task = element // insert complete TSHeaderNormDB
        console.log("element.workflow_id: ", element.workflow_id)
        oElement.workflow = element.workflow_id

/*        let resultWFHeader = null
        // read related workflow data
        await cds.tx ( async ()=>{       
            resultWFHeader =  await SELECT.from(WFHeaderNormDB) 
            .where ({ id: { '=': element.workflow_id } })  
            oElement.workflowSubject = resultWFHeader[0].subject
            console.log("resultWFHeader inside: ", resultWFHeader)
        }) 
        console.log("resultWFHeader outside: ", resultWFHeader)  */

        // determine Task result status
        switch (element.taskResult) {
            case 1:
                console.log("case 1")
                oElement.taskResultText = "Approved"
                break;
            case 2:
                console.log("case 2")
                oElement.taskResultText = "Rejected"
                break;
            default: 
                console.log("default")
                oElement.taskResultText = "Pending"
        }

        // set users
        oElement.task.recipientUsersString = "abc"

        aTemp.push(oElement)
    });
    // *** END


/*    req.data = [{
        "task" : 123,  
        "taskResultText" : "test1"
    },
    {
        "task" : 72,  
        "taskResultText" : "test2"        
    }] */

//    req.data = resultTaskHeader
    req.data = aTemp
    console.log("req.data: ", req.data)

    return req.data
}


// *******************************************************

module.exports = {
    getTaskHeaderVirtualNorm
}
