/**
 * Jest configuration for web packages.
 * Keeping this file next to the package.json file instead of providing configuration
 * with `-c ../../jest.config.base` option in package.json scripts
 * allows us to run jest tests directly from IDEs.
 */
const baseConfig = require('../../../jest.config.base');

// `coverageReporters` is a global option: it belongs to this root config, while a project entry
// carrying it is rejected as an unknown option.
const projectConfig = { ...baseConfig };
delete projectConfig.coverageReporters;

// Coin-selection tests run against both the WASM build (desktop) and the asm.js build (mobile and web).
module.exports = {
    ...baseConfig,
    projects: [{ ...projectConfig, displayName: 'wasm' }, '<rootDir>/jest.config.asmjs.cjs'],
};
