
const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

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

const getTaskHeaderVirtualNorm2 = async(req) => {
    console.log("... entered getTaskHeaderVirtualNorm2")

    // Read CSV seed files instead of querying DB (supports in-memory/no-sqlite setups)
    const dataDir = path.join(__dirname, '..', 'db', 'data')
    const tsFile = path.join(dataDir, 'bpamon-db-TSHeaderNormDB_csv')
    const wfFile = path.join(dataDir, 'bpamon-db-WFHeaderNormDB_csv')

    const parseCsv = (content) => {
        const lines = content.split(/\r?\n/).filter(l => l.trim())
        if (lines.length === 0) return []
        const headers = lines[0].split(',')
        return lines.slice(1).map(line => {
            const cols = line.split(',')
            const obj = {}
            headers.forEach((h, i) => { obj[h.trim()] = cols[i] === '' ? null : cols[i].trim() })
            return obj
        })
    }

    let resultTaskHeader = []
    let wfRows = []
    try {
        const tsContent = fs.readFileSync(tsFile, 'utf8')
        resultTaskHeader = parseCsv(tsContent)
    } catch (e) {
        resultTaskHeader = []
    }
    try {
        const wfContent = fs.readFileSync(wfFile, 'utf8')
        wfRows = parseCsv(wfContent)
    } catch (e) {
        wfRows = []
    }

    const wfMap = {}
    wfRows.forEach(w => { wfMap[w.id] = w })

    const aTemp = []
    resultTaskHeader.forEach(element => {
        const wf = wfMap[element.workflowInstanceId] || {}
        const businessKey = wf.businessKey || ''
        let documentNr = ''
        if (businessKey && businessKey.length >= 2) {
            const prefix = businessKey.substring(0,2)
            if (prefix === 'FI' || prefix === 'SD') documentNr = businessKey.substring(3)
            else if (prefix === 'MM') documentNr = businessKey.substring(5)
            else documentNr = businessKey
        }

        const taskResultText = (element.taskResult === 1) ? 'Approved' : (element.taskResult === 2) ? 'Rejected' : (element.status === 'CANCELED') ? 'Canceled' : 'Pending'
        const user = (element.recipientUsersString || '').trim().substring(0,4).toUpperCase()

        aTemp.push({
            id: element.id,
            taskSubject: element.subject,
            taskStatus: element.status,
            taskDueDate: element.dueDate,
            taskCreatedBy: element.createdBy,
            taskCreatedAt: element.createdAt,
            taskProcessor: element.processor,
            workflowInstanceId: element.workflowInstanceId,
            taskRecipientUsersString: element.recipientUsersString,
            taskRecipientGroupsString: element.recipientGroupsString,
            recipientUsers: element.recipientUsers,
            recipientGroups: element.recipientGroups,
            user: user,
            taskResult: element.taskResult,
            workflowSubject: (wf.subject || '').substring(17, 67),
            workflowStartedBy: wf.startedBy,
            businessKey: businessKey,
            documentNr: documentNr,
            taskResultText: taskResultText,
            businessArea: (businessKey||'').substring(0,2)
        })
    })

    req.data = aTemp
    return req.data
}

module.exports = {
    getTaskHeaderVirtualNorm,
    getTaskHeaderVirtualNorm2
}

