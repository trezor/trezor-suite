const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

const nativeJestConfig = require('../../../jest.config.native');

dotenv.config({ path: path.resolve(__dirname, '.env') });

// Remove Evolu module mocks from native jest config so e2e tests can use the real packages.
const {
    '^@evolu/common$': _evoluCommon,
    '^@evolu/common/evolu$': _evoluCommonEvolu,
    '^@evolu/react-native$': _evoluReactNative,
    ...restModuleNameMapper
} = nativeJestConfig.moduleNameMapper ?? {};

const projectName = process.env.TDR_PROJECT_NAME;
if (!projectName) {
    throw new Error('TDR_PROJECT_NAME environment variable is not defined');
}

const baseReporters = [
    'detox/runners/jest/reporter',
    [
        'jest-junit',
        {
            suiteName: projectName,
            outputDirectory: './reports',
            outputName: `${projectName}-junit-report.xml`,
            // Include suites that failed during initialization, before any tests could run.
            reportTestSuiteErrors: 'true',
        },
    ],
    [
        './e2e/support/reporter/attempts.js',
        { outputFile: `./reports/${projectName}-attempts.json` },
    ],
];
const githubReporter = './e2e/support/reporter/index.js';
const reporters =
    process.env.PUBLISH_RESULTS_TO_GITHUB === 'true'
        ? [...baseReporters, githubReporter]
        : baseReporters;

// A spec whose source references the private seed or a wallet credential runs only in the funded
// group, so wallet setup belongs in the spec file, not in a shared helper. Same pattern:
// suite/e2e/playwright-config/playwright-base.config.ts and .github/actions/resolve-test-matrix.
const FUNDED_SPEC = /mnemonic_secret|E2E_TEST_(MNEMONIC|PASSPHRASE)/;
const testsDir = path.join(__dirname, 'tests');
const fundedSpecs = process.env.E2E_WALLET_TESTS
    ? fs
          .readdirSync(testsDir, { recursive: true, encoding: 'utf8' })
          .filter(file => file.endsWith('.test.ts'))
          .filter(file => FUNDED_SPEC.test(fs.readFileSync(path.join(testsDir, file), 'utf8')))
          .map(file => file.replaceAll('\\', '/'))
    : [];
const testPathIgnorePatterns = ['/e2e/tests/manual/'];
if (process.env.E2E_WALLET_TESTS === 'exclude') {
    testPathIgnorePatterns.push(
        ...fundedSpecs.map(spec => `/e2e/tests/${spec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
    );
}

/** @type {import('@jest/types').Config.InitialOptions} */
module.exports = {
    ...nativeJestConfig,
    setupFiles: ['<rootDir>/e2e/jest.setup.js', ...(nativeJestConfig.setupFiles ?? [])],
    moduleNameMapper: {
        ...restModuleNameMapper,
        // Prevent @sentry/react-native from loading in the Jest worker — its AsyncExpiringMap
        // creates a module-level setInterval that keeps Jest from exiting after tests complete.
        '^@sentry/react-native$': '<rootDir>/e2e/support/mocks/sentry.js',
    },
    rootDir: process.cwd(),
    testTimeout: 120000,
    globalSetup: 'detox/runners/jest/globalSetup',
    globalTeardown: 'detox/runners/jest/globalTeardown',
    transform: {
        ...nativeJestConfig.transform,
        '^.+\\.ts$': ['ts-jest', { isolatedModules: true }],
    },
    reporters,
    testEnvironment: 'detox/runners/jest/testEnvironment',
    verbose: true,
    maxWorkers: 1,
    setupFilesAfterEnv: [
        '<rootDir>/e2e/jest.perTestFile.setup.ts',
        '<rootDir>/e2e/jest.perTestFile.teardown.ts',
    ],
    testMatch:
        process.env.E2E_WALLET_TESTS === 'only'
            ? fundedSpecs.map(spec => `<rootDir>/e2e/tests/${spec}`)
            : ['<rootDir>/e2e/tests/**/*.test.ts'],
    testPathIgnorePatterns,
    testNamePattern: process.env.TDR_GREP,
};
