import { err, ok } from '@trezor/type-utils';

import {
    DecryptionFailed,
    type EncryptableBranded,
    type EncryptionError,
    EncryptionLocked,
    EncryptionUnavailable,
    type PlatformEncryption,
    asEncryptedHex,
} from './platformEncryption';
import { createStrategyPlatformEncryption } from './strategyPlatformEncryption';

type Secret = string & EncryptableBranded;
const secret = 'secret' as Secret;

type MockEncryption = PlatformEncryption & { encrypt: jest.Mock; decrypt: jest.Mock };

const createEncryption = (encryptError?: EncryptionError) =>
    ({
        encrypt: jest.fn(({ value }) =>
            Promise.resolve(encryptError ? err(encryptError) : ok(`enc(${value})`)),
        ),
        decrypt: jest.fn(({ value }) => Promise.resolve(ok(`dec(${value})`))),
    }) as MockEncryption;

describe(createStrategyPlatformEncryption.name, () => {
    it('encrypts with the preferred strategy and tags the ciphertext with it', async () => {
        const webauthn = createEncryption();
        const safeStorage = createEncryption();
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                { id: 'webauthn', encryption: webauthn },
                { id: 'safeStorage', encryption: safeStorage },
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(ok('webauthn:enc(secret)'));
        expect(safeStorage.encrypt).not.toHaveBeenCalled();
    });

    it('falls back when the preferred strategy is unavailable, and asks it only once', async () => {
        const webauthn = createEncryption(EncryptionUnavailable('no authenticator'));
        const safeStorage = createEncryption();
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                { id: 'webauthn', encryption: webauthn },
                { id: 'safeStorage', encryption: safeStorage },
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(ok('safeStorage:enc(secret)'));
        expect(await encryption.encrypt({ value: secret })).toEqual(ok('safeStorage:enc(secret)'));
        expect(webauthn.encrypt).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['locked', EncryptionLocked('refused'), false],
        ['unavailable while enrolled', EncryptionUnavailable('passkey removed'), true],
    ])('does not fall back when the preferred strategy is %s', async (_, error, isEnrolled) => {
        const safeStorage = createEncryption();
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                {
                    id: 'webauthn',
                    encryption: createEncryption(error),
                    isEnrolled: () => isEnrolled,
                },
                { id: 'safeStorage', encryption: safeStorage },
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(err(error));
        expect(safeStorage.encrypt).not.toHaveBeenCalled();
    });

    it('fails with the last error when no strategy is available', async () => {
        const error = EncryptionUnavailable('no keychain');
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                { id: 'webauthn', encryption: createEncryption(EncryptionUnavailable('none')) },
                { id: 'safeStorage', encryption: createEncryption(error) },
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(err(error));
        expect(await encryption.encrypt({ value: secret })).toEqual(
            err(EncryptionUnavailable('No encryption strategy is available')),
        );
    });

    it.each([
        ['its own strategy', 'webauthn:abc', 'webauthn'],
        ['the legacy strategy when untagged', 'abc', 'safeStorage'],
    ])('decrypts by %s', async (_, value, expectedStrategy) => {
        const strategies = { webauthn: createEncryption(), safeStorage: createEncryption() };
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                { id: 'webauthn', encryption: strategies.webauthn },
                { id: 'safeStorage', encryption: strategies.safeStorage },
            ],
            legacyStrategyId: 'safeStorage',
        });

        const result = await encryption.decrypt({
            value: asEncryptedHex<Secret>(value),
            context: 'c',
        });

        expect(result).toEqual(ok('dec(abc)'));
        expect(
            strategies[expectedStrategy as keyof typeof strategies].decrypt,
        ).toHaveBeenCalledWith({
            value: 'abc',
            context: 'c',
        });
    });

    it('fails to decrypt a value of an unknown strategy', async () => {
        const encryption = createStrategyPlatformEncryption({
            strategies: [{ id: 'webauthn', encryption: createEncryption() }],
            legacyStrategyId: 'webauthn',
        });

        expect(await encryption.decrypt({ value: asEncryptedHex<Secret>('other:abc') })).toEqual(
            err(DecryptionFailed()),
        );
    });
});
