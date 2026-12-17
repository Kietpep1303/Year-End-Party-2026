/** @type {import('jest').Config} */
module.exports = {
    rootDir: '.',
    testEnvironment: 'node',
    preset: 'ts-jest',
    testRegex: '.*\\.spec\\.ts$',
    moduleFileExtensions: ['js', 'json', 'ts'],
    moduleNameMapper: {
        '^@src/(.*)$': '<rootDir>/src/$1',
        '^@libs/(.*)$': '<rootDir>/libs/$1',
    },
    collectCoverageFrom: ['src/**/*.(t|j)s', 'libs/**/*.(t|j)s'],
    coverageDirectory: './coverage',
};
