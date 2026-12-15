const baseConfig = require('../../jest.config.base.swc');

module.exports = {
    ...baseConfig,
    testEnvironment: 'jsdom',

    setupFilesAfterEnv: [require('path').resolve(__dirname, '../../packages/suite/jest.setup.js')],
    moduleNameMapper: {
        ...baseConfig.moduleNameMapper,
        '\\.(svg|webp)$': '<rootDir>/../../packages/suite/__mocks__/import-svg.js',
    },
    coverageThreshold: {
        global: {
            statements: 80,
            branches: 80,
            functions: 80,
            lines: 80,
        },
    },
};
