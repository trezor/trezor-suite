import { err } from '@trezor/type-utils';

import { type ObtainReferralKeyDep } from './createObtainReferralKey';
import { type SyncReferralAccountDep } from './createSyncReferralAccount';
import { referAFriendActions } from './referAFriendSlice';
import {
    type DeviceIdParams,
    type GetReferralStandardWalletDep,
    type ReferralActionResult,
    type ReferralDispatchDep,
    standardWalletUnavailableError,
} from './referralAction';

export type DeriveReferralKeyDeps = ReferralDispatchDep &
    GetReferralStandardWalletDep &
    ObtainReferralKeyDep &
    SyncReferralAccountDep;

export type DeriveReferralKey = (params: DeviceIdParams) => Promise<ReferralActionResult>;

export type DeriveReferralKeyDep = { deriveReferralKey: DeriveReferralKey };

export const createDeriveReferralKey =
    (deps: DeriveReferralKeyDeps): DeriveReferralKey =>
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

        const keyResult = await deps.obtainReferralKey(standardWallet);
        const result = keyResult.success
            ? await deps.syncReferralAccount({
                  walletDescriptor,
                  referralKey: keyResult.payload,
                  mode: 'refresh',
              })
            : keyResult;

        deps.dispatch(referAFriendActions.pendingActionFinished({ walletDescriptor }));

        return result;
    };

export const injectDeriveReferralKey = (services: {
    referAFriend: DeriveReferralKeyDep;
}): DeriveReferralKeyDep => ({
    deriveReferralKey: services.referAFriend.deriveReferralKey,
});
