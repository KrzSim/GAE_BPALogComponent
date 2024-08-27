//const crypto = require("crypto");

let nNumberChecksumTestsTotal = 0
let nNumberChecksumTestsFailed = 0


function initChecksumCounters() {
    nNumberChecksumTestsTotal = 0
    nNumberChecksumTestsFailed = 0
}


/*
// Calculate an MD5 checksum for the given data using Node.js's crypto library
function calculateMD5(data) {
	// Create an MD5 hash object
	const hash = crypto.createHash("md5");

	// Update the hash object with the data
	hash.update(data);

	// Generate the MD5 checksum in hexadecimal format
	return hash.digest("hex");
} */

function calculateCRC(data) {
    const polynomial = 0xEDB88320;
    let crc = 0xFFFFFFFF;
 
    // Iterate through each character in the data
    for (let i = 0; i < data.length; i++) {
        // XOR the current character with the current CRC value
        crc ^= data.charCodeAt(i);
 
        // Perform bitwise operations to calculate the new CRC value
        for (let j = 0; j < 8; j++) {
            crc = (crc >>> 1) ^ (crc & 1 ? polynomial : 0);
        }
    }
 
    // Perform a final XOR operation and return the CRC value
    return crc ^ 0xFFFFFFFF;
}
/*    const data = "Geeks For Geeks";
    const crcValue = calculateCRC(data);
    console.log("CRC-32 Checksum: " + crcValue.toString(16).toUpperCase());*/

// TODO: check does this support nested JSON objects?
    /*function JSONstringifyOrder(obj, space)
{
    const allKeys = new Set();
    JSON.stringify(obj, (key, value) => (allKeys.add(key), value));
    return JSON.stringify(obj, Array.from(allKeys).sort(), space);
} */

function calcChecksumNoJson(aData) {

//    let aSortedJson = JSON.stringify(aJsonData, Object.keys(aJsonData).sort())
//    console.log("calcChecksum() - sorted json: ")
//    console.log(aSortedJson)

    const checksum = calculateCRC(aData)  // calculateCRC(JSON.stringify(response));
/*    console.log("JSON length: " + aSortedJson.length);
    console.log("JSON CRC Checksum: " + checksum);
    console.log(" ") */
    return checksum
}

function calcChecksum(aJsonData) {

    let aSortedJson = JSON.stringify(aJsonData, Object.keys(aJsonData).sort())
//    console.log("calcChecksum() - sorted json: ")
//    console.log(aSortedJson)

    const checksum = calculateCRC(aSortedJson)  // calculateCRC(JSON.stringify(response));
/*    console.log("JSON length: " + aSortedJson.length);
    console.log("JSON CRC Checksum: " + checksum);
    console.log(" ") */
    return checksum
}

function compareChecksums(nCurrentWFLevel,checksum1,checksum2,bDisplayLog,sLogPrefixText,sWorkflowId,sTaskId,sExecutionLogId,sType) {
    
    let sText = ""
    if (sType === "WFHEADER") {    

        sLogPrefixText = '"'  + sLogPrefixText + '"'   // '"TEST"'

        sText = "WF lev: " + nCurrentWFLevel + " " + "HEADER " + sLogPrefixText + "  WF: " + sWorkflowId
    } else {
        sText = "WF lev:  " + nCurrentWFLevel + " " + sLogPrefixText + "  WF: " + sWorkflowId
    }

    if (sType === "WFEXELOG") {
        sText = sText + " EXE LOG: " + sExecutionLogId
    }
    if (sType === "TASK") {
        sText = sText + " TASK: " + sTaskId
    }

    if (checksum1 === checksum2) { 
        if (bDisplayLog) console.log(sText + " - checksum test SUCCESS")   
        bChecksumEqual = true
    } else { 
        if (bDisplayLog) console.log(sText + " - checksum test FAILED !!!")
        bChecksumEqual = false
        nNumberChecksumTestsFailed++
    }   

    nNumberChecksumTestsTotal++
    
    return bChecksumEqual
}

const getChecksumStats = async () => {
    return [nNumberChecksumTestsTotal, nNumberChecksumTestsFailed]
}

module.exports = {
    calcChecksum, compareChecksums, getChecksumStats, calcChecksumNoJson, initChecksumCounters
}

