// Yarn copies only the fields it knows from `publishConfig` to the published package.json, and
// `react-native` is not one of them: https://yarnpkg.com/configuration/manifest#publishConfig
module.exports = {
    name: '@trezor/plugin-publish-react-native',
    factory: () => ({
        hooks: {
            beforeWorkspacePacking: (_workspace, rawManifest) => {
                const reactNative = rawManifest.publishConfig?.['react-native'];

                if (reactNative) {
                    rawManifest['react-native'] = reactNative;
                }
            },
        },
    }),
};
