import { createSuiteSyncMultichainAccountId } from '@suite-common/suite-sync-storage';
import {
    type EnsureWalletSuiteSyncOnDep,
    type UpdateMultichainAccount,
} from '@suite-common/suite-sync-types';

export type UpdateMultichainAccountDeps = EnsureWalletSuiteSyncOnDep;

/**
 * Responsibility:
 * - Write what the user chose for one multi-chain account into the wallet's synced storage.
 *
 * The caller decides whether Suite Sync is on: ensuring the storage can ask for the device.
 */
export const createUpdateMultichainAccount =
    (deps: UpdateMultichainAccountDeps): UpdateMultichainAccount =>
    async ({ deviceStaticSessionId, multichainAccount }) => {
        const ensureWalletOnResult = await deps.ensureWalletSuiteSyncOn({
            deviceStaticSessionId,
            isWriteMode: true,
        });

        if (!ensureWalletOnResult.success) {
            return ensureWalletOnResult;
        }

        return ensureWalletOnResult.payload.data.multichainAccounts.update({
            ...multichainAccount,
            id: createSuiteSyncMultichainAccountId(multichainAccount.accountIndex),
        });
    };
