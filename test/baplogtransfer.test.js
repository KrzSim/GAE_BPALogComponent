const cds = require('@sap/cds')
const { GET, expect } = cds.test()

/*
describe(()=>{
  const test = cds.test(__dirname+'/..')
}) */

describe("OData service test", () => {
	it("serves $metadata documents in v4", async () => {
		const { headers, status, data } = await GET`/odata/bpa/customBpaMonitor/$metadata`;
		expect(status).to.equal(200);
    });

// Test case 1: Initial load
// -------------------------
// a) read BAP live data -> check that WF instance was read -> 
// b) store in HANA DB
// c) Check that data matches


	it("serves WF API Raw live data", async () => {
		const { headers, status, data } = await GET`/odata/bpa/customBpaMonitor/WorkflowInstanceRawLive`;
		expect(status).to.equal(200);
        expect(data).to.be.not.null;
        console.log("headers: ", headers)
    });
})

