module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setupEnv.js'],
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['**/*.js', '!tests/**', '!node_modules/**'],
  coverageDirectory: 'coverage',
  testTimeout: 30000,
  moduleNameMapper: {
    '^whoiser$': '<rootDir>/tests/__mocks__/whoiser.js',
  },
};
