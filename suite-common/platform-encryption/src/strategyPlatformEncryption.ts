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
    /** Whether this platform supports the strategy, checked without a prompt. */
    isAvailable: () => Promise<boolean>;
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

/** @serviceContract */
export type StrategyPlatformEncryption = PlatformEncryption & {
    /** The id of the strategy that encrypts new values, or null when none is available. */
    resolveStrategyId: () => Promise<string | null>;
};

const SEPARATOR = ':';

/**
 * Encrypts with the most preferred strategy this platform supports, e.g. a WebAuthn passkey, and
 * otherwise with the next one, e.g. the OS keychain.
 */
export const createStrategyPlatformEncryption = (
    deps: StrategyPlatformEncryptionDeps,
): StrategyPlatformEncryption => {
    const { strategies, legacyStrategyId } = deps;
    const availabilityById = new Map<string, Promise<boolean>>();

    const isAvailable = (strategy: PlatformEncryptionStrategy) => {
        let availability = availabilityById.get(strategy.id);
        if (availability === undefined) {
            availability = strategy.isAvailable().catch(() => false);
            availabilityById.set(strategy.id, availability);
        }

        return availability;
    };

    const resolveStrategy = async () => {
        const enrolledStrategy = strategies.find(strategy => strategy.isEnrolled?.());
        if (enrolledStrategy !== undefined) {
            return enrolledStrategy;
        }

        for (const strategy of strategies) {
            if (await isAvailable(strategy)) {
                return strategy;
            }
        }

        return undefined;
    };

    const encrypt = async <T extends EncryptableBranded>(
        params: EncryptParams<T>,
    ): Promise<Result<EncryptedHex<T>, EncryptionError>> => {
        let lastError: EncryptionError | undefined;

        for (;;) {
            const strategy = await resolveStrategy();
            if (strategy === undefined) {
                return err(
                    lastError ?? EncryptionUnavailable('No encryption strategy is available'),
                );
            }

            const result = await strategy.encryption.encrypt(params);
            if (result.success) {
                return ok(asEncryptedHex<T>(strategy.id + SEPARATOR + result.payload));
            }

            if (result.error.type === 'EncryptionLocked' || strategy.isEnrolled?.()) {
                return result;
            }

            // The availability check cannot see everything, e.g. a passkey created without PRF.
            availabilityById.set(strategy.id, Promise.resolve(false));
            lastError = result.error;
        }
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

    const resolveStrategyId = async () => (await resolveStrategy())?.id ?? null;

    return { encrypt, decrypt, resolveStrategyId };
};
