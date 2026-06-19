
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
// getTaskHeaderVirtualNorm2 implementation below

const getTaskHeaderVirtualNorm2 = async(req) => {
    console.log("... getTaskHeaderVirtualNorm2 handler called")
    
    // First, try to use CDS's standard query handling
    try {
        console.log("Attempting CDS standard query processing...")
        const result = await cds.run(req.query)
        console.log("✅ CDS query succeeded, returning", result ? result.length : 0, "records")
        return result
    } catch (cdErr) {
        console.log("CDS query failed, using manual CSV fallback")
    }
    
    // Fallback: Manual CSV parsing
    console.log("Falling back to manual CSV data processing...")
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
    resultTaskHeader.forEach((element, idx) => {
        const wf = wfMap[element.workflowInstanceId] || {}
        const businessKey = wf.businessKey || ''
        let documentNr = ''
        if (businessKey && businessKey.length >= 2) {
            const prefix = businessKey.substring(0,2)
            if (prefix === 'FI' || prefix === 'SD') documentNr = businessKey.substring(3)
            else if (prefix === 'MM') documentNr = businessKey.substring(5)
            else documentNr = businessKey
        }

        const taskResultText = (element.taskResult === 1 || element.taskResult === '1') ? 'Approved' : (element.taskResult === 2 || element.taskResult === '2') ? 'Rejected' : (element.status === 'CANCELED') ? 'Canceled' : 'Pending'
        const user = (element.recipientUsersString || '').trim().substring(0,4).toUpperCase()

        const businessArea = (businessKey||'').substring(0,2)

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
            businessArea: businessArea
        })
    })

    // Apply filters from OData query
    let filtered = applyFilters(aTemp, req.query.SELECT?.where)

    // Apply sorting
    if (req.query.orderBy && req.query.orderBy.length > 0) {
        filtered = applySorting(filtered, req.query.orderBy)
    }

    req.data = filtered
    console.log("✅ Returning", filtered.length, "records")
    return req.data
}

// Helper function to apply OData filters to data
const applyFilters = (data, whereClause) => {
    if (!whereClause) {
        console.log("  Applying filters: none (returning all", data.length, "records)")
        return data
    }

    try {
        const filtered = data.filter(item => evaluateWhere(item, whereClause))
        console.log(`  Applying filters: returned ${filtered.length} of ${data.length} records`)
        return filtered
    } catch (error) {
        console.error("Error applying filters:", error.message)
        return data
    }
}

// Evaluate WHERE clause recursively
const evaluateWhere = (item, clause) => {
    if (!clause) return true

    // Handle CDS array format: [{ref: ['fieldName']}, operator, {val: 'value'}]
    if (Array.isArray(clause) && clause.length === 3) {
        const fieldRef = clause[0]
        const operator = clause[1]
        const valueObj = clause[2]
        
        const fieldName = fieldRef.ref ? fieldRef.ref[0] : fieldRef
        const fieldValue = item[fieldName]
        const compareValue = valueObj.val !== undefined ? valueObj.val : valueObj
        
        return compareValues(fieldValue, compareValue, operator)
    }

    // Handle array of conditions (implicit AND)  
    if (Array.isArray(clause)) {
        return clause.every(c => evaluateWhere(item, c))
    }

    // Handle simple comparison: {ref: ['fieldName'], val: 'value', op: '='}
    if (clause.ref && typeof clause.ref === 'object' && Array.isArray(clause.ref)) {
        const fieldName = clause.ref[0]
        const fieldValue = item[fieldName]
        const op = clause.op || '='
        return compareValues(fieldValue, clause.val, op)
    }

    // Handle logical operators
    if (clause.and) {
        const andConditions = Array.isArray(clause.and) ? clause.and : [clause.and]
        return andConditions.every(c => evaluateWhere(item, c))
    }

    if (clause.or) {
        const orConditions = Array.isArray(clause.or) ? clause.or : [clause.or]
        return orConditions.some(c => evaluateWhere(item, c))
    }

    // Handle direct object with func property (for functions like contains)
    if (clause.func && clause.args) {
        return evaluateFunction(item, clause)
    }

    return true
}

// Evaluate OData functions like contains()
const evaluateFunction = (item, clause) => {
    const func = clause.func
    const args = clause.args || []

    if (func === 'contains' || func === '$contains') {
        const fieldName = args[0]?.ref ? args[0].ref[0] : args[0]
        const searchValue = args[1]?.val !== undefined ? args[1].val : args[1]
        const fieldValue = item[fieldName]
        return compareValues(fieldValue, searchValue, 'contains')
    }

    return true
}

// Compare field value with filter value
const compareValues = (fieldValue, filterValue, operator) => {
    if (!operator) operator = '='

    const field = fieldValue ? String(fieldValue).toUpperCase() : ''
    const filter = filterValue ? String(filterValue).toUpperCase() : ''

    switch (operator) {
        case '=':
        case 'eq':
            return field === filter
        case '!=':
        case 'ne':
            return field !== filter
        case 'contains':
            return field.includes(filter)
        case '<':
        case 'lt':
            return field < filter
        case '<=':
        case 'le':
            return field <= filter
        case '>':
        case 'gt':
            return field > filter
        case '>=':
        case 'ge':
            return field >= filter
        default:
            return true
    }
}

// Helper function to apply OData sorting to data
const applySorting = (data, orderBy) => {
    if (!orderBy || orderBy.length === 0) return data

    console.log("applySorting - orderBy: ", orderBy)

    const sorted = [...data]
    sorted.sort((a, b) => {
        for (const sort of orderBy) {
            const fieldName = sort.ref ? sort.ref[0] : sort
            const direction = sort.sort === 'desc' ? -1 : 1
            
            const valA = a[fieldName] || ''
            const valB = b[fieldName] || ''

            if (valA < valB) return -1 * direction
            if (valA > valB) return 1 * direction
        }
        return 0
    })

    return sorted
}

module.exports = {
    getTaskHeaderVirtualNorm,
    getTaskHeaderVirtualNorm2
}

