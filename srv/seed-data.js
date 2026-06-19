#!/usr/bin/env node

const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

/**
 * Seed database with CSV data from db/data directory
 * CSV files should follow the naming convention: <serviceName>.<entityName>_csv
 * Example: customBpaMonitor.WorkflowInstanceRawDB_csv
 * 
 * CAP automatically loads these CSV files during initialization when the naming
 * convention is followed and the database is initialized.
 */
async function seedDatabase() {
  try {
    // Get data directory path
    const dataDir = path.join(__dirname, '..', 'db', 'data');

    // Check if data directory exists
    if (!fs.existsSync(dataDir)) {
      console.log('✓ No data directory found - skipping seed');
      return;
    }

    // List available CSV files
    const files = fs.readdirSync(dataDir).filter(f => f.endsWith('_csv'));
    
    if (files.length === 0) {
      console.log('✓ No seed data files found in db/data');
      return;
    }

    console.log(`✓ Found ${files.length} seed data files:`);
    files.forEach(f => {
      const filePath = path.join(dataDir, f);
      const size = fs.statSync(filePath).size;
      console.log(`  - ${f} (${size} bytes)`);
    });

    console.log('\n✓ Data files are ready to be loaded by CAP framework');
    console.log('  Run "npm start" to load the data into SQLite database');
  } catch (error) {
    console.error('Error checking seed data:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  seedDatabase().then(() => process.exit(0));
}

module.exports = { seedDatabase };
