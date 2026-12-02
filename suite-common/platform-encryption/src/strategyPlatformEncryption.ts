import { type Result, err, ok } from '@trezor/type-utils';

import {
    type DecryptParams,
    type DecryptionError,
    DecryptionFailed,
    type EncryptParams,
    type EncryptableBranded,
    type EncryptedHex,
    type EncryptionError,
    EncryptionUnavailable,
    type PlatformEncryption,
    asEncryptedHex,
} from './platformEncryption';

export type PlatformEncryptionStrategy = {
    /** Stored with each ciphertext, so the value is decrypted by the strategy that encrypted it. */
    id: string;
    encryption: PlatformEncryption;
    /**
     * True once the user has set this strategy up. A set-up strategy that fails must not fall back
     * to a weaker one, otherwise refusing a prompt would quietly downgrade the protection.
     */
    isEnrolled?: () => boolean;
};

export type StrategyPlatformEncryptionDeps = {
    /** From the most to the least preferred. */
    strategies: [PlatformEncryptionStrategy, ...PlatformEncryptionStrategy[]];
    /** Decrypts values stored before the ciphertexts carried a strategy id. */
    legacyStrategyId: string;
};

const SEPARATOR = ':';

/**
 * Encrypts with the most preferred strategy available on this platform, e.g. a WebAuthn passkey,
 * and falls back to the next one when it is not available, e.g. the OS keychain.
 */
export const createStrategyPlatformEncryption = (
    deps: StrategyPlatformEncryptionDeps,
): PlatformEncryption => {
    const { strategies, legacyStrategyId } = deps;
    // Asked once per session, so a platform without the strategy does not prompt on every value.
    const unavailableStrategyIds = new Set<string>();

    const encrypt = async <T extends EncryptableBranded>(
        params: EncryptParams<T>,
    ): Promise<Result<EncryptedHex<T>, EncryptionError>> => {
        let lastError: EncryptionError | undefined;

        for (const strategy of strategies) {
            if (unavailableStrategyIds.has(strategy.id)) continue;

            const result = await strategy.encryption.encrypt(params);
            if (result.success) {
                return ok(asEncryptedHex<T>(strategy.id + SEPARATOR + result.payload));
            }

            if (result.error.type === 'EncryptionLocked' || strategy.isEnrolled?.()) {
                return result;
            }

            unavailableStrategyIds.add(strategy.id);
            lastError = result.error;
        }

        return err(lastError ?? EncryptionUnavailable('No encryption strategy is available'));
    };

    const decrypt = <T extends EncryptableBranded>({
        value,
        context,
    }: DecryptParams<T>): Promise<Result<T, DecryptionError>> => {
        const separatorIndex = value.indexOf(SEPARATOR);
        const strategyId =
            separatorIndex === -1 ? legacyStrategyId : value.slice(0, separatorIndex);
        const strategy = strategies.find(({ id }) => id === strategyId);
        if (strategy === undefined) {
            return Promise.resolve(err(DecryptionFailed()));
        }

        return strategy.encryption.decrypt({
            value: asEncryptedHex<T>(value.slice(separatorIndex + 1)),
            context,
        });
    };

    return { encrypt, decrypt };
};
