const cds = require("@sap/cds");

const dotenv = require('dotenv');
dotenv.config();
const uri = process.env.BPA_CONNECTION_STRING;


module.exports = cds.service.impl(function() {
    console.log("BPA API uri: ",uri);
    const { WorkflowInstance } = this.entities.WorkflowInstance;

    this.on("READ", WorkflowInstance, _getWorkflowInstances);

})

async function _getWorkflowInstances(req) {
    console.log("    entered __getWorkflowInstances");




    
}
