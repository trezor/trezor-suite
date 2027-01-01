// Detox runs read the boot provenance line from the device log, so that one module keeps its
// console.log. It only logs in Detox builds. A function because Metro first loads this config
// without a filename, which RegExp patterns reject.
const isBootProvenanceFile = filename =>
    /suite-native-app[\\/]app[\\/]src[\\/]bootProvenance\.ts$/.test(filename ?? '');

module.exports = function (api) {
    api.cache(true);

    return {
        overrides: [
            {
                exclude: isBootProvenanceFile,
                env: {
                    production: {
                        // Resolved rather than named: depcheck doesn't read plugins inside `overrides`.
                        plugins: [
                            [
                                require.resolve('babel-plugin-transform-remove-console'),
                                { exclude: ['error'] },
                            ],
                        ],
                    },
                },
            },
        ],
        presets: [['babel-preset-expo', { transformImportMeta: true }]],
        plugins: [
            ['@babel/plugin-transform-class-static-block'],
            ['inline-import', { extensions: ['.md'] }],
            // react-native-reanimated plugin has to be listed last
            ['react-native-worklets/plugin', { globals: ['__scanCodes'] }],
        ],
    };
};
