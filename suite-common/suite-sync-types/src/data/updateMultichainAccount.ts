import {
    type SuiteSyncMultichainAccount,
    type SuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import type { StaticSessionId } from '@trezor/connect';
import { type Result } from '@trezor/type-utils';

import { type EnsureWalletSuiteSyncOnErrors } from '../storage/ensureWalletSuiteSyncOn';

export type UpdateMultichainAccountParams = {
    deviceStaticSessionId: StaticSessionId;
    multichainAccount: Omit<SuiteSyncMultichainAccount, 'id'>;
};

export type UpdateMultichainAccount = (
    params: UpdateMultichainAccountParams,
) => Promise<Result<void, EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError>>;

export type UpdateMultichainAccountDep = { updateMultichainAccount: UpdateMultichainAccount };

export const injectUpdateMultichainAccount = (services: any): UpdateMultichainAccountDep => ({
    updateMultichainAccount: services.suiteSync.updateMultichainAccount,
});
