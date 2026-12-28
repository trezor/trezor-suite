const path = require('path');

const babelConfig = {
    presets: [
        ['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }],
        '@babel/preset-typescript',
        [
            '@babel/preset-react',
            {
                runtime: 'automatic',
            },
        ],
    ],
    plugins: [['@babel/plugin-proposal-decorators', { version: '2023-11' }]],
};

// Lists what to skip, not what to transform: a list of ES modules breaks with each new one.
const untransformedPackages = [
    '@bufbuild/protobuf',
    '@sentry/core',
    '@sinclair/typebox',
    '@stellar/stellar-sdk',
    'aria-query',
    'lodash',
    'react-dom',
    'viem',
];

module.exports = {
    rootDir: process.cwd(),
    // An array of file extensions your modules use
    moduleFileExtensions: ['js', 'jsx', 'ts', 'tsx'],

    // The glob patterns Jest uses to detect test files
    testMatch: ['**/?(*.)+(spec|test).[tj]s?(x)'],

    // An array of regexp pattern strings that are matched against all test paths, matched tests are skipped
    testPathIgnorePatterns: [
        '/node_modules/',
        '/libDev/',
        '/lib/',
        '/dist/',
        '/build/',
        '/build-electron/',
        '/coverage/',
        '/public/',
    ],

    transform: {
        '\\.(js|jsx|ts|tsx)$': ['babel-jest', babelConfig],
    },

    transformIgnorePatterns: [
        `/node_modules/(${untransformedPackages.join('|')})(?!.*/node_modules/)/`,
    ],

    // Coverage is still collected and its thresholds enforced; only the text reporter's table is
    // dropped from the output. The json/lcov artifacts are written as before.
    coverageReporters: ['clover', 'json', 'lcov'],
    // The generated Stablecoin API schemas are one ~9k-line file; instrumenting it makes Babel print
    // a "code generator has deoptimised" note on every run and says nothing about test quality.
    coveragePathIgnorePatterns: ['/node_modules/', '/earn-stablecoin-defs/'],

    // An array of regexp patterns that are matched against all source file paths before re-running tests in watch mode
    watchPathIgnorePatterns: ['libDev', 'lib'],

    // An array of regexp pattern strings that are matched against all module paths before those paths are
    // to be considered 'visible' to the module loader
    modulePathIgnorePatterns: ['libDev'],
    moduleNameMapper: {
        '^reselect$': path.resolve(__dirname, 'suite-native/test-utils/src/mocks/reselectMock.ts'),
        // Enforce usage of JS version of bcrypto in tests because on CI we don't build native modules because it's slowing yarn install
        '^bcrypto/lib/(.*)$': 'bcrypto/lib/$1-browser',
        '^uint8array-tools$': require.resolve('uint8array-tools'), // same case as with uuid
        '^usb$': '<rootDir>../../packages/transport/mocks/usb.js', // "usb" package causes memory leaks
    },
};
