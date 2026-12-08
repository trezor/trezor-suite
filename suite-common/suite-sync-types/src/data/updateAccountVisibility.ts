import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type AccountKey } from '@suite-common/wallet-types';
import type { StaticSessionId } from '@trezor/connect';
import { type Result } from '@trezor/type-utils';

import { type WithSuiteSyncStorage } from './withSuiteSyncStorage';
import { type EnsureWalletSuiteSyncOnErrors } from '../storage/ensureWalletSuiteSyncOn';

export type UpdateAccountVisibilityParams = {
    deviceStaticSessionId: StaticSessionId;
    accountKey: AccountKey;
    isHidden: boolean;
};

export type UpdateAccountVisibility = (
    params: UpdateAccountVisibilityParams,
) => Promise<Result<void, EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError>>;

export type UpdateAccountVisibilityDep = { updateAccountVisibility: UpdateAccountVisibility };

export const injectUpdateAccountVisibility = (services: any): UpdateAccountVisibilityDep => ({
    updateAccountVisibility: services.suiteSync.updateAccountVisibility,
});

export type WriteAccountVisibilityParams = WithSuiteSyncStorage<UpdateAccountVisibilityParams>;

export type WriteAccountVisibility = (
    params: WriteAccountVisibilityParams,
) => Result<void, SuiteSyncUpdateError>;

export type WriteAccountVisibilityDep = { writeAccountVisibility: WriteAccountVisibility };
