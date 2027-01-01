import { type WalletDescriptor } from '@trezor/device-utils';

import { type SyncReferralAccountDep } from './createSyncReferralAccount';
import { type LoadReferralKeyDep } from './key/createLoadReferralKey';
import { referAFriendActions } from './referAFriendSlice';
import { type DeviceIdParams, type ReferralDispatchDep } from './referralAction';

export type FetchReferralAccountDeps = ReferralDispatchDep &
    LoadReferralKeyDep &
    SyncReferralAccountDep & {
        getLinkedWalletDescriptor: (deviceId: string) => WalletDescriptor | null;
    };

export type FetchReferralAccount = (params: DeviceIdParams) => Promise<void>;

export type FetchReferralAccountDep = { fetchReferralAccount: FetchReferralAccount };

/**
 * Loads the account of the device's standard wallet with a stored link, without any device
 * interaction. Without a usable key, it only marks the key as missing, the user then derives it
 * explicitly.
 */
export const createFetchReferralAccount =
    (deps: FetchReferralAccountDeps): FetchReferralAccount =>
    async ({ deviceId }) => {
        const walletDescriptor = deps.getLinkedWalletDescriptor(deviceId);

        if (walletDescriptor === null) return;

        deps.dispatch(referAFriendActions.accountRequested({ walletDescriptor }));

        const referralKey = await deps.loadReferralKey({ walletDescriptor });

        if (referralKey === null) {
            deps.dispatch(referAFriendActions.accountKeyMissing({ walletDescriptor }));

            return;
        }

        await deps.syncReferralAccount({ mode: 'refresh', walletDescriptor, referralKey });
    };

export const injectFetchReferralAccount = (services: {
    referAFriend: FetchReferralAccountDep;
}): FetchReferralAccountDep => ({
    fetchReferralAccount: services.referAFriend.fetchReferralAccount,
});
