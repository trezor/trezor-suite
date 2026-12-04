import { type DesktopApi } from '@suite/desktop-app-api';
import {
    type DecryptParams,
    type EncryptParams,
    type EncryptableBranded,
    type PlatformEncryption,
    asEncryptedHex,
    asPlatformEncryptionStrategyId,
} from '@suite-common/platform-encryption';
import { ok } from '@trezor/type-utils';

export const SAFE_STORAGE_STRATEGY_ID = asPlatformEncryptionStrategyId('safeStorage');

export type ElectronPlatformEncryptionDeps = {
    desktopApi: DesktopApi;
};

export const createElectronPlatformEncryption = (
    deps: ElectronPlatformEncryptionDeps,
): PlatformEncryption => ({
    encrypt: async <T extends EncryptableBranded>({ value }: EncryptParams<T>) => {
        const result = await deps.desktopApi.safeStoreEncrypt({ value });

        return result.success ? ok(asEncryptedHex(result.payload as T)) : result;
    },

    decrypt: async <T extends EncryptableBranded>({ value }: DecryptParams<T>) => {
        const result = await deps.desktopApi.safeStoreDecrypt({ value });

        return result.success ? ok(result.payload as T) : result;
    },
});
