/* eslint-disable import/no-default-export */

import { sentryWebpackPlugin } from '@sentry/webpack-plugin';
import childProcess from 'child_process';
import fs from 'fs';
import { sync } from 'glob';
import TerserPlugin from 'minimizer-webpack-plugin';
import path from 'path';
import { pathToFileURL } from 'url';
import webpack from 'webpack';

import { suiteVersion } from '../../../packages/suite/package.json';
import pkg from '../../desktop-app/package.json';
import uriSchemes from '../../desktop-app/uriSchemes.json';

const { NODE_ENV, IS_CODESIGN_BUILD, SENTRY_AUTH_TOKEN } = process.env;

const PROJECT = 'desktop';

/* **** ENV VARIABLES **** */

// If local dev server, else development or production packaged app.
const isDev = NODE_ENV !== 'production';
// If production packaged app, else development or local dev server.
const isCodesignBuild = IS_CODESIGN_BUILD === 'true';
// See docs/packages/desktop-app/index.md for more details on the app environments.

// Read signature public key
const keyPath = path.join(__dirname, '../scripts/app-key.asc');
const appKey = fs.readFileSync(keyPath, 'utf-8');

// Get git revision
const gitRevision = childProcess.execSync('git rev-parse HEAD').toString().trim();

/**
 * Assemble release name for Sentry
 * Same definition is in suite-app/app/webpack/createBaseConfig.ts,
 * but reusing is not straightforward because this is JS script run by Node during build.
 */
const sentryRelease = `${suiteVersion}.${PROJECT}${
    isCodesignBuild ? '.codesign' : ''
}.${gitRevision}`;

/* **** ENTRY POINTS **** */

const source = path.join(__dirname, '..', 'src');
const dist = path.join(__dirname, '../../desktop-app/dist');

const threadPath = path.join(source, 'threads');
const threads = sync(`${threadPath}/**/*.ts`).map(globMatch => {
    // glob sync has non-standard output on Windows,
    // so we need to process the glob matches with node.path to normalize them both for Unix & Windows
    const absPath = path.resolve(globMatch);
    const relPath = path.relative(threadPath, absPath);

    return path.join(`threads`, relPath.replace('.ts', ''));
});

// Add Windows Hello child process to the build
const winHelloChildProcessKey = 'winHelloChildProcess'; // must match the expected /dist filename that WinHelloProcessManager requires
const winHelloChildProcessPath = path.join(
    __dirname,
    '../../../suite/desktop-app-native-bindings/src/winHelloChildProcess.ts',
);

/* **** RUNTIME REQUIRE DEPENDENCIES ****
 a.k.a. externals
 Any package that needs a runtime require() call in electron-main or electron-preload
 must be listed in desktop-app/package.json "dependencies"

 But how do I tell?
 1. Run `yarn workspace @suite-app/desktop-app build:app`
 2. the build fails if your local trezor-suite repo path ends up in dist/**.js
    (buildPathGuardPlugin below), since Suite would likely crash on another computer.
*/
const dependencies = Object.keys(pkg.dependencies);

const repoRoot = path.join(__dirname, '../../..');

/**
 * Fails a production build whose scripts contain this checkout's path, e.g. an inlined
 * `import.meta.url`. That path exists only on the build machine.
 */
const buildPathGuardPlugin: webpack.WebpackPluginInstance = {
    apply(compiler) {
        // As a plain path, escaped in a JS string (Windows) and as a file URL.
        const buildPaths = [
            repoRoot,
            JSON.stringify(repoRoot).slice(1, -1),
            pathToFileURL(repoRoot).href,
        ];

        compiler.hooks.thisCompilation.tap('BuildPathGuard', compilation => {
            compilation.hooks.processAssets.tap(
                { name: 'BuildPathGuard', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ANALYSE },
                assets => {
                    const leakingAssets = Object.entries(assets)
                        .filter(([name, asset]) => {
                            if (!name.endsWith('.js')) return false;
                            const code = asset.source().toString();

                            return buildPaths.some(buildPath => code.includes(buildPath));
                        })
                        .map(([name]) => name);
                    if (leakingAssets.length === 0) return;

                    compilation.errors.push(
                        new webpack.WebpackError(
                            `This machine's path (${repoRoot}) is in ${leakingAssets.join(', ')}, so the app would break on any other machine. ` +
                                `Usually an inlined import.meta.url: check that the NormalModuleReplacementPlugin for Sentry's preload-injection.js still matches.`,
                        ),
                    );
                },
            );
        });
    },
};

/* **** CONFIG **** */

const config: webpack.Configuration = {
    target: 'electron-main',
    mode: isDev ? 'development' : 'production',
    ...(isDev ? { parallelism: 3 } : {}),
    devtool: 'source-map',
    // Note that the entries key is important, it sets the the output file name in dist/
    entry: [
        // NOTE: in DEV ONLY pick app with react dev tools installed
        { app: isDev ? 'app-with-devtools' : 'app' },
        { preload: 'preload' },
        ...threads.map(thread => ({ [String(thread)]: thread })),
    ].reduce(
        (prev, cur) => ({
            ...prev,
            ...Object.entries(cur).reduce(
                (acc, [key, value]) => ({
                    ...acc,
                    [key]: path.resolve(__dirname, `../src/${value}.ts`),
                }),
                {},
            ),
        }),
        { [winHelloChildProcessKey]: winHelloChildProcessPath },
    ),
    output: {
        filename: '[name].js',
        chunkFilename: a => {
            const { name, id } = a.chunk ?? {};

            if (id && typeof id === 'string' && /node_modules/.test(id)) return `vendor/[name].js`;

            if (name && /-api-index-ts$/.test(name)) return `${name.replace(/-index-ts$/, '')}.js`;

            return '[name].js';
        },
        path: dist,
        publicPath: './',
        library: { type: 'umd' },
    },
    // `library.type: 'umd'` defaults externalsType to 'umd', which requires all externals eagerly
    // at bundle load. node-commonjs requires each one when it is first imported, so a broken native
    // addon fails where it is used instead of crashing the app at startup.
    externalsType: 'node-commonjs',
    externals: [
        ...dependencies,
        'bufferutil', // optional dependency of ws lib
        'utf-8-validate', // optional dependency of ws lib
    ],
    module: {
        rules: [
            {
                test: /\.js$/,
                exclude: /node_modules/,
                use: ['babel-loader'],
            },
            {
                test: /\.ts$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: ['@babel/preset-typescript'],
                    },
                },
            },
            {
                test: /\.node$/,
                loader: 'node-loader',
            },
        ],
    },
    resolve: {
        modules: ['node_modules'],
        mainFields: ['module', 'main'],
        extensions: ['.ts', '.js'],
        alias: {
            ...(process.env.TEST_BUILD === 'true'
                ? {
                      '@suite-common/message-system/files/config.v1':
                          '@suite-common/message-system/build-mock/config.v1',
                  }
                : {}),
            '@emurgo/cardano-serialization-lib-nodejs': '@emurgo/cardano-serialization-lib-browser',
            '@trezor/connect$': '@trezor/connect/src/index', // alternative for "module": "src/index" in connect's package.json
        },
    },
    performance: {
        hints: false,
    },
    optimization: {
        splitChunks: {
            // The preload runs sandboxed (`sandbox: true` in src/libs/createMainWindow.ts), where
            // `require` loads only a few built-in modules and never a file, so a chunk split out of
            // it can never load.
            chunks: chunk => chunk.name !== 'preload',
            name(_: any, chunks: any) {
                if (chunks.every((item: any) => item.name)) {
                    return chunks.length > 1
                        ? `shared/${chunks.map((item: any) => item.name.split('/').pop()).join('~')}`
                        : chunks[0].name;
                }
            },
        },
        minimizer: [
            new TerserPlugin({
                extractComments: false,
                terserOptions: {
                    format: {
                        comments: false,
                    },
                },
            }),
        ],
    },
    plugins: [
        new webpack.DefinePlugin({
            'process.env.NODE_ENV': JSON.stringify(NODE_ENV),
            'process.env.COMMITHASH': JSON.stringify(gitRevision),
            'process.env.APP_PUBKEY': JSON.stringify(appKey),
            'process.env.PROTOCOLS': JSON.stringify(uriSchemes),
            'process.env.VERSION': JSON.stringify(suiteVersion),
            'process.env.SENTRY_RELEASE': JSON.stringify(sentryRelease),
            'process.env.SUITE_TYPE': JSON.stringify(PROJECT),
            'process.env.IS_CODESIGN_BUILD': `"${isCodesignBuild}"`, // to keep it as string "true"/"false" and not boolean
            'process.env.NODE_BACKEND': JSON.stringify('js'),
            'process.env.WS_NO_BUFFER_UTIL': true, // ignore bufferutils import in ws lib (https://github.com/trezor/trezor-suite/pull/11225)
        }),
        // Keeps the build machine's path out of app.js; see sentry-preload-injection.ts.
        new webpack.NormalModuleReplacementPlugin(
            /@sentry[\\/]electron[\\/]esm[\\/]main[\\/]integrations[\\/]preload-injection\.js$/,
            path.join(__dirname, 'sentry-preload-injection.ts'),
        ),
        ...(isDev ? [] : [buildPathGuardPlugin]),
        ...(!isDev && SENTRY_AUTH_TOKEN
            ? [
                  sentryWebpackPlugin({
                      telemetry: false,
                      org: 'satoshilabs',
                      project: 'trezor-suite',
                      authToken: SENTRY_AUTH_TOKEN,
                      release: { name: sentryRelease },
                      sourcemaps: {
                          assets: path.join(dist, '**'),
                      },
                  }),
              ]
            : []),
    ],

    // We are using WASM package - it's much faster (https://github.com/Emurgo/cardano-serialization-lib)
    // This option makes it possible
    // Unfortunately Cardano Serialization Lib triggers webpack warning:
    // "Critical dependency: the request of a dependency is an expression" due to require in generated wasm module
    // https://github.com/Emurgo/cardano-serialization-lib/issues/119
    experiments: { asyncWebAssembly: true },
    ignoreWarnings: [{ module: /cardano-serialization-lib-browser/ }],
};

export default config;
