// Both lists mirror the workspaces in the root `package.json`. The trailing slash keeps short names
// such as `@suite/` or `networks/` from matching unrelated ones that only start the same.
const TREZOR_PACKAGES_SCOPES = [
    '@trezor',
    '@suite-common',
    '@suite-native',
    '@suite-native-app/',
    '@suite/',
    '@suite-app/',
    '@suite-cli/',
];
const PACKAGES_PATHS = [
    'packages/',
    'suite-common/',
    'suite-native/',
    'suite-native-app/',
    'suite/',
    'suite-app/',
    'suite-cli/',
    'networks/',
    'scripts/',
];

const RELATIVE_PATH_REGEX = new RegExp(`(?:\\.\\./){2,}(?:${PACKAGES_PATHS.join('|')})`);

module.exports = {
    TREZOR_PACKAGES_SCOPES,
    RELATIVE_PATH_REGEX,
};
