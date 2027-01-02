import { checkSecurityViolation } from './metroSecureResolver';

describe('checkSecurityViolation', () => {
    it('should detect violation when accessing @trezor scoped package from node_modules', () => {
        const result = checkSecurityViolation({
            moduleName: '@trezor/connect',
            originModulePath: 'path/to/node_modules/some-package/index.js',
        });

        expect(result.isViolation).toBe(true);
    });

    it('should detect violation when using relative path inside node_modules', () => {
        const result = checkSecurityViolation({
            moduleName: '../../@trezor/connect/src/utils',
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });

        expect(result.isViolation).toBe(true);
    });

    it('should detect violation when using relative path inside node_modules 2', () => {
        const result = checkSecurityViolation({
            moduleName: '../../../node_modules/@trezor/connect/src/utils',
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });

        expect(result.isViolation).toBe(true);
    });

    it('should detect violation when using relative path from node_modules', () => {
        const result = checkSecurityViolation({
            moduleName: '../../../packages/connect/src/utils',
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });

        expect(result.isViolation).toBe(true);
    });

    it('should detect violation when using crazy relative path from node_modules', () => {
        const result = checkSecurityViolation({
            moduleName: '../../scripts/../packages/connect/src/utils',
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });

        expect(result.isViolation).toBe(true);
    });

    it.each([
        '@suite-common/wallet-core',
        '@suite-native/atoms',
        '@suite-native-app/app',
        '@suite/intl',
        '@suite\\intl',
        '@suite-app/app',
        '@suite-cli/app',
        '../../../suite-common/wallet-core/src/index',
        '../../../suite-native/atoms/src/index',
        '../../../suite-native-app/app/src/index',
        '../../../suite/intl/src/index',
        '../../../suite-app/app/src/index',
        '../../../suite-cli/app/src/index',
        '../../../networks/cardano/network-cardano/src/index',
        '../../../scripts/ci/index',
        '..\\..\\..\\scripts\\ci\\index',
    ])('should block %s for a third-party package and allow it for our own', moduleName => {
        const fromThirdParty = checkSecurityViolation({
            moduleName,
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });
        const fromOwnPackage = checkSecurityViolation({
            moduleName,
            originModulePath: 'path/to/suite/analytics/src/index.ts',
        });

        expect(fromThirdParty.isViolation).toBe(true);
        expect(fromOwnPackage.isViolation).toBe(false);
    });

    it.each([
        '@suitelike/core',
        'some-suite/core',
        '../../networks',
        '../../suite.js',
        './networks/mainnet',
    ])('should allow %s, which only resembles our names, for a third-party package', moduleName => {
        const result = checkSecurityViolation({
            moduleName,
            originModulePath: 'path/to/node_modules/external-lib/index.js',
        });

        expect(result.isViolation).toBe(false);
    });

    it('should allow @trezor imports from non-node_modules location', () => {
        const result = checkSecurityViolation({
            moduleName: '@trezor/connect',
            originModulePath: 'path/to/src/components/index.ts',
        });

        expect(result.isViolation).toBe(false);
    });

    it('should allow relative imports from non-node_modules location', () => {
        const result = checkSecurityViolation({
            moduleName: '../utils',
            originModulePath: 'path/to/src/components/index.ts',
        });

        expect(result.isViolation).toBe(false);
    });

    it('should allow regular node_modules imports', () => {
        const result = checkSecurityViolation({
            moduleName: 'react',
            originModulePath: 'path/to/node_modules/some-package/index.js',
        });

        expect(result.isViolation).toBe(false);
    });
});
