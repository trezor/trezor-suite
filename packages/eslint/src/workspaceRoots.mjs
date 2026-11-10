import { fileURLToPath } from 'node:url';

export const allRoots = {
    networks: 'networks',
    packages: 'packages',
    suite: 'suite',
    suiteApp: 'suite-app',
    suiteCli: 'suite-cli',
    suiteCommon: 'suite-common',
    suiteNative: 'suite-native',
    suiteNativeApp: 'suite-native-app',
};

export const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

/**
 * Resolves the shared blocks' `files` from the repository root, not from the nearest `eslint.config.mjs`.
 * @param {import('eslint').Linter.Config[]} configs
 */
export const withRepoBasePath = configs =>
    configs.map(config => ({ basePath: repoRoot, ...config }));
