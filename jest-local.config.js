module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: ['srv/**/*.js', '!srv/**/*.test.js'],
  testMatch: ['<rootDir>/test/**/*.test.js'],
  coverageThreshold: {
    global: {
      branches: 0,
      functions: 0,
      lines: 0,
      statements: 0
    }
  },
  testTimeout: 10000,
  verbose: true,
  // Disable code transformation to avoid SQLite compilation issues
  transformIgnorePatterns: [
    'node_modules/(?!(@sap|@cap-js)/)',
  ],
  setupFilesAfterEnv: ['<rootDir>/test/setup.js']
};
