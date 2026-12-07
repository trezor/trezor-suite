const baseConfig = require('../../jest.config.base.swc');

module.exports = {
    ...baseConfig,
    testEnvironment: 'jsdom',
    // jsdom lacks TextEncoder/TextDecoder, which @trezor/connect reaches for at import time.
    setupFiles: ['../../suite-common/test-utils/src/jsdomGlobalPolyfills.js'],
};
