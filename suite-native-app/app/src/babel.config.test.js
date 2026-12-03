const { transformSync } = require('@babel/core');
const path = require('path');

const babelConfig = require('../babel.config');

const appRoot = path.resolve(__dirname, '..');

// Everything but presets and plugins: babel-preset-expo does not load under jest's resolver.
const { presets, plugins, ...consoleStrippingOptions } = babelConfig({ cache: () => {} });

const transformForProduction = filename =>
    transformSync("console.log('sample');\nconsole.error('failure');", {
        configFile: false,
        babelrc: false,
        cwd: appRoot,
        envName: 'production',
        filename,
        ...consoleStrippingOptions,
    }).code;

describe('babel.config.js console stripping in production', () => {
    it('keeps console.log in the performance sample logger, which Detox runs read', () => {
        const code = transformForProduction(
            path.join(appRoot, '../../suite-native/performance-metrics/src/performanceLog.ts'),
        );

        expect(code).toContain("console.log('sample')");
    });

    it('strips console.log from every other file and keeps console.error', () => {
        const code = transformForProduction(
            path.join(
                appRoot,
                '../../suite-native/performance-metrics/src/useScreenPerformance.ts',
            ),
        );

        expect(code).not.toContain('console.log');
        expect(code).toContain("console.error('failure')");
    });
});
