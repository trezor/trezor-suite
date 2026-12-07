// Coin-selection tests against the generated asm.js build shipped by the mobile and web apps. SWC because
// Babel runs out of heap on the multi-megabyte file.
const baseConfig = require('../../../jest.config.base.swc');

// A project entry cannot carry global options; the root config owns `coverageReporters`.
const projectConfig = { ...baseConfig };
delete projectConfig.coverageReporters;

module.exports = {
    ...projectConfig,
    displayName: 'asmjs',
    testMatch: ['**/coinSelectionParity.test.ts', '**/coinSelectionScenarios.test.ts'],
    globals: { ...projectConfig.globals, CARDANO_SERIALIZATION_LIB_BUILD: 'generated/csl-asmjs' },
    moduleNameMapper: {
        ...projectConfig.moduleNameMapper,
        '^@emurgo/cardano-serialization-lib-(nodejs|browser)$':
            '<rootDir>/generated/csl-asmjs/cardano_serialization_lib.js',
    },
};
