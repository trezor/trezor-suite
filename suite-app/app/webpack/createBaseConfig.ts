/* eslint-disable import/no-extraneous-dependencies -- build-time tooling belongs in devDependencies */
import { sentryWebpackPlugin } from '@sentry/webpack-plugin';
import { version as coreJsVersion } from 'core-js/package.json';
import TerserPlugin from 'minimizer-webpack-plugin';
import path, { resolve } from 'path';
import webpack from 'webpack';
import { BundleAnalyzerPlugin } from 'webpack-bundle-analyzer';

// Get Suite App version from the Suite package.json
import { WebpackSecurityCheckPlugin } from '@trezor/bundler-security';
// eslint-disable-next-line local-rules/no-package-deep-imports -- the Suite version lives in its manifest
import { suiteVersion } from '@trezor/suite/package.json';

import {
    isAnalyzing,
    isCodesignBuild,
    isDev,
    isTanstackReactQueryDevTools,
    reduxLoggerEnabled,
    sentryAuthToken,
    shouldInstrumentCode,
    transportBrowserPing,
} from './env';
import { getRevision } from './git';
import { reactCompilerOptions } from './reactCompiler';

// Prevent "webpack: TypeError: Do not know how to serialize a BigInt"
// @ts-expect-error
BigInt.prototype.toJSON = function toJSON() {
    return this.toString();
};

const gitRevision = getRevision();

/**
 * babel-loader's default cache identifier is `core<@babel/core version>,loader<babel-loader
 * version>`, and supplying the option replaces that default instead of extending it — hence the
 * restatement here. Everything else about the babel config is already covered by the per-file cache
 * key, which hashes the resolved options. What that key never sees is a plugin's version, so an
 * in-place bump of the compiler would otherwise be served from a stale cache.
 */
const babelCacheIdentifier = [
    `core${require('@babel/core/package.json').version}`,
    `loader${require('babel-loader/package.json').version}`,
    `react-compiler${require('babel-plugin-react-compiler/package.json').version}`,
].join(',');

export type BaseConfigOptions = {
    /** Identifies the application in `process.env.SUITE_TYPE` and in the Sentry release name. */
    suiteType: 'web' | 'desktop';
    /** Application directory owning the `build` output, used to locate source maps. */
    baseDir: string;
    /**
     * Prefix every emitted asset URL is resolved against. The desktop renderer loads from
     * `file://` inside the packaged app, so it must be relative.
     */
    assetPrefix: string;
    /**
     * Absolute path to the app's own browserslist file, applied to Webpack's `target` and Babel's `@babel/preset-env`.
     */
    browserslistConfigPath: string;
};

export const createBaseConfig = ({
    suiteType,
    baseDir,
    assetPrefix,
    browserslistConfigPath,
}: BaseConfigOptions): webpack.Configuration => {
    /**
     * Assemble release name for Sentry
     * Same definition is in suite-app/desktop-app-main/webpack/core.webpack.config.ts
     */
    const sentryRelease = `${suiteVersion}.${suiteType}${
        isCodesignBuild ? '.codesign' : ''
    }.${gitRevision}`;

    return {
        mode: 'production',
        devtool: 'source-map',
        output: {
            publicPath: `${assetPrefix}/`,
            filename: 'js/[name].[contenthash:8].js',
            chunkFilename: 'js/[id].[contenthash:8].js',
            assetModuleFilename: `assets/[hash][ext][query]`,
            pathinfo: false,
        },
        resolve: {
            extensions: ['.ts', '.tsx', '.js', '.jsx'],
            modules: ['node_modules'],
            alias: {
                // recharts deep-imports 29 lodash functions from the CJS build, which cannot be
                // tree-shaken or scope-hoisted. lodash-es is the same 4.18.1 code as ESM with
                // `sideEffects: false`, so the same imports shrink by ~30%. Prefix alias: `lodash/get`
                // becomes `lodash-es/get`, and `lodash-es/*` is left alone.
                lodash: 'lodash-es',
            },
            fallback: {
                // Polyfills crypto API for NodeJS libraries in the browser. 'crypto' does not run without 'stream'
                crypto: require.resolve('crypto-browserify'), // required by multiple dependencies
                stream: require.resolve('stream-browserify'), // required by utxo-lib and keccak
                util: require.resolve('util'), // required by "xrpl.js"
                assert: require.resolve('assert'), // required by multiple dependencies
                events: require.resolve('events'),
                // Not required
                child_process: false,
                dgram: false, // TODO: remove once UdpTransport is wired via dependency injection (follow-up PR) and the static import from TransportList is gone
                fs: false, // ignore "fs" import in fastxpub (hd-wallet)
                net: false,
                tls: false,
                os: false, // usb
                path: false, // usb
                https: false,
                http: false,
                zlib: false,
                url: false,
                /**
                 * asn1.js@4.10.1 (crypto-browserify) falls back when its `vm` call throws.
                 * vm-browserify would `eval` instead,
                 * which a CSP without 'unsafe-eval' reports as a violation.
                 */
                vm: false,
            },
            // Prefer the ESM 'module' entry over 'browser', which in several packages points at a
            // UMD or pre-bundled file that cannot be tree-shaken (e.g. dropbox).
            mainFields: ['module', 'browser', 'main'],
        },
        optimization: {
            splitChunks: {
                chunks: 'all',
                name(_: any, chunks: any) {
                    if (chunks.length > 1 && chunks.every((item: any) => item.name)) {
                        return `shared/${chunks.map((item: any) => item.name.split('/').pop()).join('~')}`;
                    }
                },
                cacheGroups: {
                    react: {
                        chunks: 'initial',
                        name: 'react',
                        test: /[\\/]node_modules[\\/]react/,
                    },
                    vendors: {
                        chunks: 'initial',
                        name: 'vendors',
                        test: /[\\/]node_modules[\\/](?!react)/,
                    },
                    components: {
                        chunks: 'initial',
                        name: 'components',
                        test: /[\\/]packages[\\/]components[\\/]/,
                    },
                },
            },
            minimizer: [
                new TerserPlugin({
                    parallel: true,
                    extractComments: false,
                }),
            ],
            emitOnErrors: true,
            moduleIds: 'deterministic',
            usedExports: true,
        },
        performance: {
            hints: false,
            maxAssetSize: 10 * 1000 * 1000,
            maxEntrypointSize: 1000 * 1000,
        },
        module: {
            // Throw error on missing exports instead of warning
            strictExportPresence: true,
            rules: [
                // Allow extensionless imports from ESM packages in node_modules (webpack 5 strict ESM)
                {
                    test: /\.m?js$/,
                    include: /node_modules/,
                    resolve: {
                        fullySpecified: false,
                    },
                },
                // TypeScript/JavaScript
                {
                    test: /\.(j|t)sx?$/,
                    exclude: [
                        /node_modules/i,
                        // Generated asm.js build of Cardano Serialization Lib, already plain JS (~7 s of babel per cold build).
                        /[\\/]generated[\\/]csl-asmjs[\\/]/,
                    ],
                    use: {
                        loader: 'babel-loader',
                        options: {
                            cacheDirectory: !shouldInstrumentCode,
                            cacheIdentifier: babelCacheIdentifier,
                            presets: [
                                ['@babel/preset-react', { runtime: 'automatic' }],
                                '@babel/preset-typescript',
                                [
                                    '@babel/preset-env',
                                    {
                                        /*
                                         The coreJS version needs to be specified exactly. If we specified just `3`,
                                         it would be parsed as 3.0.0, so all the polyfills that coreJS provides between
                                         3.0.0 and current version would be unavailable to babel → polyfills would not be applied.
                                        */
                                        corejs: coreJsVersion,
                                        /*
                                         WARNING: node_modules are excluded from babel loader, so the browserslist
                                         specified here is not applied to node_modules. The code is not transpiled to
                                         the compatible syntax. There is a danger if we install a dependency with newer
                                         syntax, that it will break (mainly for old Web browsers, while Desktop uses a
                                         predictable, fairly new Chromium version).
                                         This only pertains syntax. Fortunately, all unsupported globals and methods are
                                         polyfilled by the coreJS static import, see useBuiltIns setting.
                                         TODO: apply also on node_modules, then we can delete the static coreJS import in MainWeb.tsx
                                        */
                                        configPath: browserslistConfigPath,
                                        shippedProposals: true,
                                        /*
                                         `entry` rewrites the global `import 'core-js/actual'`, imported in
                                         suite-app/web-app & suite-app/desktop-app-renderer, to only those polyfills that the
                                         browserslist targets lack, instead of shipping all the ~440 core-js features.
                                        */
                                        useBuiltIns: 'entry',
                                    },
                                ],
                            ],
                            plugins: [
                                // Must run first so the React Compiler sees the original React AST before other transforms.
                                ['babel-plugin-react-compiler', reactCompilerOptions],
                                [
                                    'babel-plugin-styled-components',
                                    {
                                        displayName: true,
                                        preprocess: true,
                                    },
                                ],
                                ...(isDev ? ['react-refresh/babel'] : []),
                                ...(shouldInstrumentCode
                                    ? [
                                          [
                                              'istanbul',
                                              {
                                                  cwd: resolve(__dirname, '../../../'),
                                                  coverageGlobalScope: 'globalThis',
                                                  coverageGlobalScopeFunc: false,
                                                  include: [
                                                      'packages/*/src/**/*',
                                                      'suite-common/*/src/**/*',
                                                  ],
                                                  exclude: [
                                                      '**/*.test.{ts,tsx,js,jsx}',
                                                      '**/*.spec.{ts,tsx,js,jsx}',
                                                      '**/__tests__/**',
                                                      '**/tests/**',
                                                      '**/test/**',
                                                      '**/e2e/**',
                                                  ],
                                                  extension: ['.js', '.jsx', '.ts', '.tsx'],
                                              },
                                          ],
                                      ]
                                    : []),
                            ],
                        },
                    },
                },
                {
                    test: /\.md/,
                    use: [{ loader: 'raw-loader' }],
                },
                // Images
                {
                    test: /\.(gif|jpe?g|png|svg|webp)$/,
                    type: 'asset/resource',
                },
            ],
        },
        plugins: [
            new WebpackSecurityCheckPlugin(),
            new webpack.ProgressPlugin(),
            new webpack.DefinePlugin({
                'process.browser': true,
                'process.env.SUITE_TYPE': JSON.stringify(suiteType),
                'process.env.VERSION': JSON.stringify(suiteVersion),
                'process.env.COMMITHASH': JSON.stringify(gitRevision),
                'process.env.ASSET_PREFIX': JSON.stringify(assetPrefix),
                'process.env.IS_CODESIGN_BUILD': `"${isCodesignBuild}"`, // to keep it as string "true"/"false" and not boolean
                'process.env.SENTRY_RELEASE': JSON.stringify(sentryRelease),
                'process.env.TANSTACK_REACT_QUERY_DEV_TOOLS': JSON.stringify(
                    isTanstackReactQueryDevTools,
                ),
                'process.env.TRANSPORT_BROWSER_PING': JSON.stringify(transportBrowserPing),
                'process.env.REDUX_LOGGER_ENABLED': JSON.stringify(reduxLoggerEnabled),
                __SENTRY_DEBUG__: isDev,
                // Keeps Sentry tracing/performance code in the bundle. Must stay truthy for
                // browserTracingIntegration (transactions, Web Vitals) and trace-lifecycle profiling
                // to work; setting it false tree-shakes all of that out at build time.
                __SENTRY_TRACING__: true,
            }),
            new webpack.ProvidePlugin({
                Buffer: ['buffer', 'Buffer'],
                process: 'process',
            }),
            ...(isAnalyzing
                ? [
                      new BundleAnalyzerPlugin({
                          openAnalyzer: true,
                          analyzerMode: isDev ? 'server' : 'static',
                      }),
                  ]
                : []),
            ...(!isDev && sentryAuthToken
                ? [
                      sentryWebpackPlugin({
                          telemetry: false,
                          org: 'satoshilabs',
                          project: 'trezor-suite',
                          authToken: sentryAuthToken,
                          release: { name: sentryRelease },
                          sourcemaps: {
                              assets: path.join(baseDir, 'build', '**'),
                              ignore: ['static/connect'], // connect does not contain source maps for now
                          },
                      }),
                  ]
                : []),
        ],
        ignoreWarnings: [
            // checkAuthenticityProof (see comment on how subtle is used there), should be safe to suppress this message
            warning =>
                warning.message.includes(
                    "export 'subtle' (imported as 'crypto') was not found in 'crypto' ",
                ),
        ],
    };
};
