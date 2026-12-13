import { err } from '@trezor/type-utils';

import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { type SyncReferralAccountDep } from './createSyncReferralAccount';
import { referAFriendActions } from './referAFriendSlice';
import {
    type GetReferralStandardWalletDep,
    type ReferralAction,
    type ReferralDispatchDep,
    standardWalletUnavailableError,
} from './referralAction';

export type DeriveReferralKeyDeps = ReferralDispatchDep &
    GetReferralStandardWalletDep &
    ObtainReferralKeyDep &
    SyncReferralAccountDep;

export const createDeriveReferralKey =
    (deps: DeriveReferralKeyDeps): ReferralAction =>
    async ({ deviceId }) => {
        const standardWallet = deps.getReferralStandardWallet(deviceId);

        if (standardWallet === null) return err(standardWalletUnavailableError);

        const { walletDescriptor } = standardWallet;

        deps.dispatch(
            referAFriendActions.pendingActionStarted({
                walletDescriptor,
                pendingAction: 'deriveKey',
            }),
        );

        try {
            const keyResult = await deps.obtainReferralKey(standardWallet);

            if (!keyResult.success) {
                return keyResult;
            }

            return await deps.syncReferralAccount({
                walletDescriptor,
                referralKey: keyResult.payload,
                mode: 'refresh',
            });
        } finally {
            deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));
        }
    };
