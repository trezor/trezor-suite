import { getAccountKeyExposureTier } from './getAccountKeyExposureTier';
import { mockKeyExposureAccount } from '../mocks/mockKeyExposureAccount';

describe(getAccountKeyExposureTier.name, () => {
    it.each([
        ["m/84'/0'/0'", 'hash-protected'],
        ["m/49'/0'/0'", 'hash-protected'],
        ["m/44'/0'/0'", 'hash-protected'],
        ["m/86'/0'/0'", 'key-visible'],
        ["m/10025'/0'/0'/1'", 'key-visible'],
    ] as const)('treats %s as %s', (path, expected) => {
        expect(getAccountKeyExposureTier(mockKeyExposureAccount({ path }))).toBe(expected);
    });

    it('trusts the account type even when the path is not recognised', () => {
        const account = mockKeyExposureAccount({ path: "m/999'/0'/0'", accountType: 'taproot' });

        expect(getAccountKeyExposureTier(account)).toBe('key-visible');
    });

    it('refuses to claim protection for an unrecognised derivation path', () => {
        const account = mockKeyExposureAccount({ path: "m/999'/0'/0'" });

        expect(getAccountKeyExposureTier(account)).toBe('unknown');
    });
});
