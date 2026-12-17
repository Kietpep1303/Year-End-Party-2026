/** @type {import('jest').Config} */
// End-to-end tests: the real app against a real Postgres. `npm run test:e2e` creates a fresh `<DB_DATABASE>_test` database,
// runs the migrations on it, and never touches the application database. Run serially because the tests share that database.
module.exports = {
    rootDir: '.',
    testEnvironment: 'node',
    preset: 'ts-jest',
    testRegex: 'test/e2e/.*\\.e2e-spec\\.ts$',
    moduleFileExtensions: ['js', 'json', 'ts'],
    moduleNameMapper: {
        '^@src/(.*)$': '<rootDir>/src/$1',
        '^@libs/(.*)$': '<rootDir>/libs/$1',
    },
    globalSetup: '<rootDir>/test/e2e/globalSetup.ts',
    testTimeout: 60000,
    maxWorkers: 1,
};
