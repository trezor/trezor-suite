import {
    type EnsureWalletSuiteSyncOnDep,
    type UpdateAccountVisibility,
    type WriteAccountVisibilityDep,
} from '@suite-common/suite-sync-types';

export type UpdateAccountVisibilityDeps = EnsureWalletSuiteSyncOnDep & WriteAccountVisibilityDep;

export const createUpdateAccountVisibility =
    (deps: UpdateAccountVisibilityDeps): UpdateAccountVisibility =>
    async params => {
        const ensureWalletOnResult = await deps.ensureWalletSuiteSyncOn({
            deviceStaticSessionId: params.deviceStaticSessionId,
            isWriteMode: true,
        });

        if (!ensureWalletOnResult.success) {
            return ensureWalletOnResult;
        }

        return deps.writeAccountVisibility({ storage: ensureWalletOnResult.payload, data: params });
    };
