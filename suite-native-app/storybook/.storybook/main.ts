import type { StorybookConfig } from '@storybook/react-native-web-vite';
import { createRequire } from 'module';
import path from 'path';
import { InlineConfig, mergeConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

const require = createRequire(import.meta.url);

const main: StorybookConfig = {
    stories: ['../../../suite-native/**/stories/**/*.stories.?(ts|tsx|js|jsx)'],
    staticDirs: [
        '../../../suite-common/icons/iconFontsMobile',
        '../../../packages/theme/fonts',
        '../web/static/js',
    ],
    framework: {
        name: '@storybook/react-native-web-vite',
        options: {
            pluginReactOptions: {
                babel: {
                    configFile: false,
                    plugins: [
                        ['@babel/plugin-transform-class-static-block'],
                        ['react-native-worklets/plugin'],
                    ],
                },
            },
        },
    },

    viteFinal(config) {
        const myConfig: InlineConfig = {
            resolve: {
                alias: {
                    // fixes Skia for web
                    // see: https://github.com/Shopify/react-native-skia/discussions/2420#discussioncomment-12972538
                    'react-native/Libraries/Image/AssetRegistry': path.resolve(
                        path.dirname('.'),
                        '..',
                        '..',
                        'node_modules',
                        'react-native-web/dist/modules/AssetRegistry',
                    ),
                    // react-native-svg web build imports @react-native/assets-registry, which
                    // React Native 0.88 no longer ships; react-native-web provides the same registry
                    '@react-native/assets-registry/registry':
                        require.resolve('react-native-web/dist/modules/AssetRegistry'),
                    // @formatjs packages export ./polyfill.js but imports use ./polyfill (no extension)
                    // Vite enforces strict exports resolution so we alias to the full paths
                    '@formatjs/intl-getcanonicallocales/polyfill':
                        require.resolve('@formatjs/intl-getcanonicallocales/polyfill.js'),
                    '@formatjs/intl-locale/polyfill':
                        require.resolve('@formatjs/intl-locale/polyfill.js'),
                    '@formatjs/intl-listformat/polyfill':
                        require.resolve('@formatjs/intl-listformat/polyfill.js'),
                },
            },
            // process.version is accessed by readable-stream (bundled inside browserify-sign →
            // crypto-browserify) during dep pre-bundling, before the vite-plugin-node-polyfills
            // process shim is applied. Without this define, process.version is undefined and
            // readable-stream v2 throws "Cannot read properties of undefined (reading 'slice')".
            define: {
                'process.version': '"v18.0.0"',
            },
            plugins: [
                nodePolyfills(),
                {
                    // Vite ignores @trezor/connect's "react-native" package.json field and
                    // resolves to workers.browser.ts, which Vite's worker plugin can't bundle.
                    // Redirect to a stub that exports all workers as undefined — the real
                    // workers.native.ts pulls in ElectrumWorker → tcp.ts → net.Socket,
                    // that breaks the build and is unused in Storybook anyway.
                    name: 'redirect-connect-workers-to-native',
                    enforce: 'pre',
                    resolveId(source) {
                        if (
                            source.endsWith('/workers/workers') ||
                            source === '../workers/workers'
                        ) {
                            return require.resolve('./mocks/workers.ts');
                        }

                        return null;
                    },
                },
                {
                    // The Android ContextMenu imports XML icons, which Vite can't load, and native
                    // Expo UI views, which throw on the web. Redirect to a stub without the menu.
                    name: 'redirect-context-menu-to-web-stub',
                    enforce: 'pre',
                    resolveId(source) {
                        if (source.endsWith('/ContextMenu/ContextMenu')) {
                            return require.resolve('./mocks/ContextMenu.tsx');
                        }

                        return null;
                    },
                },
            ],
        };

        return mergeConfig(config, myConfig);
    },
};

export default main;
