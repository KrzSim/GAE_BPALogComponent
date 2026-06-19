// test/setup.js - Setup file for local testing without native SQLite module

// Suppress SQLite warnings during tests
process.env.NODE_ENV = 'test';

// Set a longer timeout for CDS initialization
jest.setTimeout(15000);

// Mock the better-sqlite3 module before anything else loads it
jest.mock('better-sqlite3', () => {
  const MockDatabase = jest.fn(function() {
    this.prepare = jest.fn(() => ({
      run: jest.fn(),
      get: jest.fn(),
      all: jest.fn(),
      bind: jest.fn(function() { return this; })
    }));
    this.transaction = jest.fn((fn) => fn);
    this.close = jest.fn();
    this.exec = jest.fn();
    this.pragma = jest.fn();
    this.function = jest.fn(() => this); // Add function method for SQL functions
    this.aggregate = jest.fn(() => this);
    this.create = jest.fn(() => this);
    this.backup = jest.fn(() => Promise.resolve());
    this.serialize = jest.fn(() => {});
    this.parallel = jest.fn(() => {});
    this.unsafeMode = jest.fn(() => this);
    this.readonly = jest.fn(() => this);
  });
  
  return MockDatabase;
}, { virtual: true });

// Mock native modules that might have compilation issues
jest.mock('@sap/native-pkg', () => {
  return {};
}, { virtual: true });

console.log('✓ Test environment configured for local development');
console.log('✓ SQLite3 mocked - tests will run without database compilation');


