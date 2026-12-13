const baseConfig = require('../../jest.config.native');

/**
 * Runs this package's sources through the React Compiler, as Metro does in the app
 * (`experiments.reactCompiler`), so tests see the memoized output: `@swc/jest` runs no babel
 * plugin and cannot catch frozen `getValues()` reads or `formState` spreads.
 */
const reactCompilerTransform = [
    'babel-jest',
    {
        presets: ['babel-preset-expo'],
        caller: {
            name: 'metro',
            bundler: 'metro',
            platform: process.env.EXPO_OS,
            supportsReactCompiler: true,
        },
    },
];

module.exports = {
    ...baseConfig,
    transform: {
        '/module-send/src/(?!.*\\.test\\.).+\\.tsx?$': reactCompilerTransform,
        ...baseConfig.transform,
    },
};
