/**
 * Local Development Test Setup
 * This provides a testing environment that doesn't require native SQLite compilation
 * Useful for environments with group policy restrictions
 */

const cds = require('@sap/cds')

// Start test server without database
async function getTestInstance() {
  const csn = cds.model
  
  // Create a test instance that doesn't require database binding
  const test = cds.test()
  
  return test
}

module.exports = { getTestInstance }
