import pluginLocalRules from 'eslint-plugin-local-rules';

import { areTypeAwareRulesConfigured } from './ruleSets.mjs';
import { allRoots } from './workspaceRoots.mjs';
/**
 * @typedef {import('eslint').Linter.Config} Config
 */

// These packages, since they are publishable are exporting minimal stuff that is needed for 3rd parties and we don't want to bloat the index.ts
// Instead of that, we're going to ignore the deep-import rule for these packages.
const publishableTrezorPackages = [
    '@trezor/blockchain-link',
    '@trezor/blockchain-link-types',
    '@trezor/blockchain-link-utils',
    '@trezor/network-bitcoin',
    '@trezor/network-cardano',
    '@trezor/network-ethereum',
    '@trezor/network-ripple',
    '@trezor/network-solana',
    '@trezor/network-stellar',
    '@trezor/network-tron',
    '@trezor/connect',
    '@trezor/connect-common',
    '@trezor/connect-core',
    '@trezor/connect-data',
    '@trezor/connect-mobile',
    '@trezor/connect-plugin-ethereum',
    '@trezor/connect-plugin-stellar',
    '@trezor/connect-web',
    '@trezor/connect-webextension',
    '@trezor/crypto-utils',
    '@trezor/device-authenticity',
    '@trezor/device-utils',
    '@trezor/env-utils',
    '@trezor/protobuf',
    '@trezor/protocol',
    '@trezor/schema-utils',
    '@trezor/transport',
    '@trezor/type-utils',
    '@trezor/utils',
    '@trezor/utxo-lib',
    '@trezor/websocket-client',
    '@suite-common/schemas',
];

const packagesWithSectionEntryPoints = [
    '@suite-common/earn-stablecoin',
    '@suite-common/earn-stablecoin-api',
];

/** @type {Config[]} */
export const localRulesConfig = [
    {
        plugins: {
            'local-rules': pluginLocalRules,
        },
        rules: {
            'local-rules/no-override-ds-component': [
                'error',
                { packageNames: ['@trezor/components', '@trezor/product-components'] },
            ],
            'local-rules/no-unlimited-disable': 'error',
        },
    },
    {
        files: [
            allRoots.suite,
            allRoots.suiteApp,
            allRoots.suiteCli,
            allRoots.suiteNative,
            allRoots.suiteNativeApp,
            allRoots.suiteCommon,
        ].map(root => `${root}/**/*.{js,mjs,cjs,ts,jsx,tsx}`),
        rules: {
            'local-rules/no-package-deep-imports': [
                'error',
                {
                    packageScopes: [
                        '@suite-native',
                        '@suite-native-app',
                        '@suite',
                        '@suite-app',
                        '@suite-cli',
                        '@suite-common',
                        '@trezor',
                    ],
                    ignoredPackages: [
                        ...publishableTrezorPackages,
                        ...packagesWithSectionEntryPoints,
                    ],
                    allowedEntryPointPatterns: [
                        // Packages expose reusable test mocks (`/mocks`) and platform-specific React
                        // bindings (`/react` for web and desktop, `/react-native` for native) through
                        // dedicated public entry points.
                        /^@(?:suite-native|suite-native-app|suite|suite-app|suite-cli|suite-common|trezor)\/[^/]+\/(?:mocks|react|react-native)$/,
                        // Node CLI services have a dedicated public entry point.
                        /^@suite-common\/icons\/scripts$/,
                        // Suite test setup imports global polyfills through this side-effect-only entry point.
                        /^@suite-common\/test-utils\/globalOverrides$/,
                        // `@suite/intl` ships the translation catalogs as files next to its sources;
                        // e2e tests import a catalog by path to assert translated text.
                        /^@suite\/intl\/translations\/[\w-]+\.json$/,
                    ],
                },
            ],
            'local-rules/analytics-event-name': 'error',
        },
    },
    {
        files: [allRoots.suite, allRoots.suiteCommon, allRoots.suiteNative].map(
            root => `${root}/analytics/src/events/**/*.ts`,
        ),
        rules: {
            'local-rules/analytics-event-status': 'error',
        },
    },
    {
        files: [`${allRoots.suiteCommon}/**/*.{js,mjs,cjs,ts,jsx,tsx}`],
        rules: {
            'local-rules/no-suite-imports-in-suite-common': 'error',
        },
    },
    {
        files: [
            `${allRoots.packages}/suite`,
            allRoots.suite,
            allRoots.suiteApp,
            allRoots.suiteCommon,
            allRoots.suiteNative,
            allRoots.suiteNativeApp,
        ].map(root => `${root}/**/*.{ts,tsx}`),
        rules: {
            'local-rules/no-selector-only-hooks': 'error',
        },
    },
    {
        files: [
            allRoots.networks,
            `${allRoots.packages}/suite`,
            allRoots.suite,
            allRoots.suiteApp,
            allRoots.suiteCli,
            allRoots.suiteCommon,
        ].map(root => `${root}/**/*.{ts,tsx}`),
        rules: {
            'local-rules/enforce-named-parameter-types': 'error',
        },
    },
    {
        files: ['**/src/**/*.{ts,tsx}'],
        ignores: ['**/__fixtures__/**', '**/*.test.{ts,tsx}', '**/*.type-test.ts'],
        rules: {
            'local-rules/enforce-di-factory-contracts': 'error',
            'local-rules/enforce-thunk-contracts': 'error',
            'local-rules/enforce-thunk-names': 'error',
        },
    },
    ...(areTypeAwareRulesConfigured
        ? [
              {
                  files: Object.values(allRoots).map(root => `${root}/**/src/**/*.{ts,tsx}`),
                  rules: {
                      'local-rules/no-unused-intersection-members': 'error',
                  },
              },
          ]
        : []),
];
