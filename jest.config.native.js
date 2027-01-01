const {
    moduleFileExtensions,
    testMatch,
    testPathIgnorePatterns,
    watchPathIgnorePatterns,
    moduleNameMapper,
} = require('./jest.config.base');

process.env.EXPO_OS ??= 'ios';

const babelConfig = {
    presets: ['babel-preset-expo'],
    caller: {
        name: 'metro',
        bundler: 'metro',
        platform: process.env.EXPO_OS,
    },
};

const swcConfig = require('./jest.config.swc-transform');

module.exports = {
    rootDir: process.cwd(),
    moduleFileExtensions,
    testMatch,
    testPathIgnorePatterns,
    watchPathIgnorePatterns,
    moduleNameMapper: {
        ...moduleNameMapper,
        '^@evolu/react-native$': '<rootDir>/../../suite-native/test-utils/src/mocks/evoluMock.ts',
        '^(@formatjs/[^/]+)/(polyfill|locale-data/.+)$': '<rootDir>/../../node_modules/$1/$2',
    },
    testEnvironment: 'jsdom',
    preset: 'jest-expo',
    // Resolves Reanimated/Worklets to their web variants under jest. Without it the native
    // initializers run and throw (e.g. `setCSSEventHandler is not available in JSReanimated`).
    // See https://docs.swmansion.com/react-native-reanimated/docs/guides/testing/
    resolver: 'react-native-reanimated/jest/resolver',
    // SWC has no Flow support; React Native source in node_modules (allowed through
    // transformIgnorePatterns) ships Flow types, so .js/.jsx must go through babel.
    // Inspiration from GH issue comment: https://github.com/swc-project/jest/issues/85#issuecomment-1122482982
    transform: {
        '\\.(ts|tsx)$': ['@swc/jest', swcConfig],
        '\\.(js|jsx)$': ['babel-jest', babelConfig],
    },
    transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|@shopify/react-native-skia|@shopify/flash-list|@noble|@scure|@evolu|kysely|random|nanoid|msgpackr|@gorhom|uuid|react-intl|@formatjs/*|intl-messageformat)',
    ],

    // Coverage is still collected and its thresholds enforced; only the text reporter's table is
    // dropped from the output. The json/lcov artifacts are written as before.
    coverageReporters: ['clover', 'json', 'lcov'],
    // The generated Stablecoin API schemas are one ~9k-line file; instrumenting it makes Babel print
    // a "code generator has deoptimised" note on every run and says nothing about test quality.
    coveragePathIgnorePatterns: ['/node_modules/', '/earn-stablecoin-defs/'],
    workerIdleMemoryLimit: process.env.CI ? undefined : '1GB',
    maxWorkers: '50%',
    setupFiles: [
        '<rootDir>/../../suite-native/test-utils/src/mocks/reanimatedMock.js',
        '<rootDir>/../../suite-native/test-utils/src/mocks/expoAndRNMock.jsx',
        '<rootDir>/../../suite-native/test-utils/src/mocks/everstakeJestSetup.js',
        '<rootDir>/../../suite-native/test-utils/src/mocks/TextEncoderMock.js',
        '<rootDir>/../../suite-native/test-utils/src/mocks/randomUUIDMock.js',
        '<rootDir>/../../node_modules/@shopify/react-native-skia/jestSetup.js',
        '<rootDir>/../../node_modules/@shopify/flash-list/jestSetup.js',
        '<rootDir>/../../node_modules/react-native-gesture-handler/jestSetup.js',
        '<rootDir>/../../suite-native/firmware/src/jestSetup.js',
        '<rootDir>/../../suite-native/connection-status/src/jestSetup.js',
        '<rootDir>/../../suite-native/react-native-graph/src/jestSetup.js',
        '<rootDir>/../../suite-native/atoms/src/jestSetup.jsx',
        '<rootDir>/../../suite-native-app/module-trading/src/jest.setup.tsx',
        '<rootDir>/../../suite-native/trading-quote-utils/src/jest.setup.tsx',
        '<rootDir>/../../suite-native-app/module-connect-popup/src/jest.setup.ts',
        '<rootDir>/../../suite-native-app/module-device-onboarding/src/jest.setup.ts',
        '<rootDir>/../../suite-native/config/src/jest.setup.ts',
        '<rootDir>/../../suite-native/intl/src/jest.setup.ts',
    ],
};
