/** @type {import('jest').Config} */
export default {
    testEnvironment: 'node',
    testMatch: ['**/tests/**/*.test.ts'],
    collectCoverage: true,
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'lcov'],
    preset: 'ts-jest/presets/default-esm',
    extensionsToTreatAsEsm: ['.ts'],
    transform: {
        '^.+\\.tsx?$': ['ts-jest', {
            useESM: true,
            tsconfig: '<rootDir>/tests/tsconfig.json'
        }]
    },
    moduleNameMapper: {
        // 测试直连源码，无需先构建 ai-forge-parser
        '^ai-forge-parser$': '<rootDir>/../ai-forge-parser/src/index.ts',
        // parser 源码中的 @/*（与 sandbox 的 @/sandbox 等并存；下列前缀专指 parser）
        '^@/utils/(.*)$': '<rootDir>/../ai-forge-parser/src/utils/$1',
        '^@/tokenizers$': '<rootDir>/../ai-forge-parser/src/tokenizers/index.ts',
        '^@/tokenizers/(.*)$': '<rootDir>/../ai-forge-parser/src/tokenizers/$1',
        '^@/(.*)$': '<rootDir>/src/$1',
        '^(\\.{1,2}/.*)\\.js$': '$1'
    },
    transformIgnorePatterns: [
        'node_modules/(?!(comlink)/)'
    ]
};