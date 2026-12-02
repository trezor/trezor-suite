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
import {
    type PlatformEncryptionStrategy,
    createStrategyPlatformEncryption,
} from './strategyPlatformEncryption';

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

const createStrategy = (
    id: string,
    overrides: Partial<PlatformEncryptionStrategy> = {},
): PlatformEncryptionStrategy & { encryption: MockEncryption; isAvailable: jest.Mock } =>
    ({
        id,
        encryption: createEncryption(),
        isAvailable: jest.fn(() => Promise.resolve(true)),
        ...overrides,
    }) as PlatformEncryptionStrategy & { encryption: MockEncryption; isAvailable: jest.Mock };

describe(createStrategyPlatformEncryption.name, () => {
    it('encrypts with the preferred strategy and tags the ciphertext with it', async () => {
        const webauthn = createStrategy('webauthn');
        const safeStorage = createStrategy('safeStorage');
        const encryption = createStrategyPlatformEncryption({
            strategies: [webauthn, safeStorage],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(ok('webauthn:enc(secret)'));
        expect(safeStorage.encryption.encrypt).not.toHaveBeenCalled();
    });

    it('skips a strategy that the platform does not support, and checks it only once', async () => {
        const webauthn = createStrategy('webauthn', {
            isAvailable: jest.fn(() => Promise.resolve(false)),
        });
        const safeStorage = createStrategy('safeStorage');
        const encryption = createStrategyPlatformEncryption({
            strategies: [webauthn, safeStorage],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.resolveStrategyId()).toBe('safeStorage');
        expect(await encryption.encrypt({ value: secret })).toEqual(ok('safeStorage:enc(secret)'));
        expect(webauthn.encryption.encrypt).not.toHaveBeenCalled();
        expect(webauthn.isAvailable).toHaveBeenCalledTimes(1);
    });

    it('treats a failing availability check as unavailable', async () => {
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                createStrategy('webauthn', {
                    isAvailable: () => Promise.reject(new Error('no IPC')),
                }),
                createStrategy('safeStorage'),
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.resolveStrategyId()).toBe('safeStorage');
    });

    it('uses the enrolled strategy without checking the availability', async () => {
        const webauthn = createStrategy('webauthn');
        const safeStorage = createStrategy('safeStorage', { isEnrolled: () => true });
        const encryption = createStrategyPlatformEncryption({
            strategies: [webauthn, safeStorage],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.resolveStrategyId()).toBe('safeStorage');
        expect(webauthn.isAvailable).not.toHaveBeenCalled();
    });

    it('falls back when the preferred strategy fails as unavailable, and asks it only once', async () => {
        const webauthn = createStrategy('webauthn', {
            encryption: createEncryption(EncryptionUnavailable('no PRF')),
        });
        const encryption = createStrategyPlatformEncryption({
            strategies: [webauthn, createStrategy('safeStorage')],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(ok('safeStorage:enc(secret)'));
        expect(await encryption.encrypt({ value: secret })).toEqual(ok('safeStorage:enc(secret)'));
        expect(webauthn.encryption.encrypt).toHaveBeenCalledTimes(1);
        expect(await encryption.resolveStrategyId()).toBe('safeStorage');
    });

    it.each([
        ['locked', EncryptionLocked('refused'), false],
        ['unavailable while enrolled', EncryptionUnavailable('passkey removed'), true],
    ])('does not fall back when the preferred strategy is %s', async (_, error, isEnrolled) => {
        const safeStorage = createStrategy('safeStorage');
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                createStrategy('webauthn', {
                    encryption: createEncryption(error),
                    isEnrolled: () => isEnrolled,
                }),
                safeStorage,
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(err(error));
        expect(safeStorage.encryption.encrypt).not.toHaveBeenCalled();
    });

    it('fails with the last error when no strategy can encrypt', async () => {
        const error = EncryptionUnavailable('no keychain');
        const encryption = createStrategyPlatformEncryption({
            strategies: [
                createStrategy('webauthn', {
                    encryption: createEncryption(EncryptionUnavailable('none')),
                }),
                createStrategy('safeStorage', { encryption: createEncryption(error) }),
            ],
            legacyStrategyId: 'safeStorage',
        });

        expect(await encryption.encrypt({ value: secret })).toEqual(err(error));
        expect(await encryption.encrypt({ value: secret })).toEqual(
            err(EncryptionUnavailable('No encryption strategy is available')),
        );
        expect(await encryption.resolveStrategyId()).toBeNull();
    });

    it.each([
        ['its own strategy', 'webauthn:abc', 'webauthn'],
        ['the legacy strategy when untagged', 'abc', 'safeStorage'],
    ])('decrypts by %s', async (_, value, expectedStrategy) => {
        const strategies = {
            webauthn: createStrategy('webauthn'),
            safeStorage: createStrategy('safeStorage'),
        };
        const encryption = createStrategyPlatformEncryption({
            strategies: [strategies.webauthn, strategies.safeStorage],
            legacyStrategyId: 'safeStorage',
        });

        const result = await encryption.decrypt({
            value: asEncryptedHex<Secret>(value),
            context: 'c',
        });

        expect(result).toEqual(ok('dec(abc)'));
        expect(
            strategies[expectedStrategy as keyof typeof strategies].encryption.decrypt,
        ).toHaveBeenCalledWith({
            value: 'abc',
            context: 'c',
        });
    });

    it('fails to decrypt a value of an unknown strategy', async () => {
        const encryption = createStrategyPlatformEncryption({
            strategies: [createStrategy('webauthn')],
            legacyStrategyId: 'webauthn',
        });

        expect(await encryption.decrypt({ value: asEncryptedHex<Secret>('other:abc') })).toEqual(
            err(DecryptionFailed()),
        );
    });
});
