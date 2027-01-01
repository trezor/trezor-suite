import { type Dispatch } from '@reduxjs/toolkit';

import { type AnalyticsDep } from '@suite-common/analytics';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import { type TrezorDeviceWithState } from '@suite-common/suite-types';
import { type GetTrezorConnectDep } from '@trezor/connect-common';
import { type WalletDescriptor } from '@trezor/device-utils';

import { type ReferralApiFetchDeps, createReferralApiFetch } from './api/createReferralApiFetch';
import { type DeriveReferralKeyDep, createDeriveReferralKey } from './createDeriveReferralKey';
import {
    type FetchReferralAccountDep,
    createFetchReferralAccount,
} from './createFetchReferralAccount';
import {
    type FetchReferralProgramDep,
    createFetchReferralProgram,
} from './createFetchReferralProgram';
import {
    type JoinReferralProgramDep,
    createJoinReferralProgram,
} from './createJoinReferralProgram';
import {
    type LeaveReferralProgramDep,
    createLeaveReferralProgram,
} from './createLeaveReferralProgram';
import { createObtainReferralKey } from './createObtainReferralKey';
import { createSyncReferralAccount } from './createSyncReferralAccount';
import {
    type GetEncryptedReferralKeyDep,
    createLoadReferralKey,
} from './key/createLoadReferralKey';
import { createReferralKeySessionCache } from './key/createReferralKeySessionCache';
import { createRetrieveReferralKeyFromDevice } from './key/createRetrieveReferralKeyFromDevice';
import { createSaveReferralKey } from './key/createSaveReferralKey';
import { type ReferralStandardWallet } from './referralAction';

export type ReferAFriend = FetchReferralProgramDep &
    FetchReferralAccountDep &
    JoinReferralProgramDep &
    DeriveReferralKeyDep &
    LeaveReferralProgramDep;

export type ReferAFriendDep = { referAFriend: ReferAFriend };

type ReferAFriendCompositionRoot = ReferAFriend & {
    dispose: () => void;
};

export type ReferAFriendCompositionRootDeps = {
    dispatch: Dispatch;
    hasReferralLink: (walletDescriptor: WalletDescriptor) => boolean;
    getStandardWalletByDeviceId: (deviceId: string) => TrezorDeviceWithState | null;
    getStandardWalletDescriptorByDeviceId: (deviceId: string) => WalletDescriptor | null;
} & AnalyticsDep &
    GetEncryptedReferralKeyDep &
    PlatformEncryptionDep &
    GetTrezorConnectDep<'cipherKeyValue'> &
    ReferralApiFetchDeps;

export const createReferAFriendCompositionRoot = (
    deps: ReferAFriendCompositionRootDeps,
): ReferAFriendCompositionRoot => {
    const referralKeySessionCache = createReferralKeySessionCache();

    const referralApiFetch = createReferralApiFetch({
        fetch: deps.fetch,
        getReferAFriendApiUrl: deps.getReferAFriendApiUrl,
    });
    const keyStorageDeps = {
        dispatch: deps.dispatch,
        platformEncryption: deps.platformEncryption,
        referralKeySessionCache,
    };
    const loadReferralKey = createLoadReferralKey({
        ...keyStorageDeps,
        getEncryptedReferralKey: deps.getEncryptedReferralKey,
    });
    const obtainReferralKey = createObtainReferralKey({
        loadReferralKey,
        saveReferralKey: createSaveReferralKey(keyStorageDeps),
        retrieveReferralKeyFromDevice: createRetrieveReferralKeyFromDevice({
            getTrezorConnect: deps.getTrezorConnect,
        }),
    });

    const syncReferralAccount = createSyncReferralAccount({
        dispatch: deps.dispatch,
        referralApiFetch,
        removeReferralKeyFromSession: referralKeySessionCache.remove,
    });
    const getReferralStandardWallet = (deviceId: string): ReferralStandardWallet | null => {
        const device = deps.getStandardWalletByDeviceId(deviceId);
        const walletDescriptor = deps.getStandardWalletDescriptorByDeviceId(deviceId);

        return device === null || walletDescriptor === null ? null : { device, walletDescriptor };
    };
    const actionDeps = {
        dispatch: deps.dispatch,
        getReferralStandardWallet,
        obtainReferralKey,
    };

    return {
        fetchReferralProgram: createFetchReferralProgram({
            dispatch: deps.dispatch,
            referralApiFetch,
        }),
        fetchReferralAccount: createFetchReferralAccount({
            dispatch: deps.dispatch,
            getLinkedWalletDescriptor: deviceId => {
                const descriptor = deps.getStandardWalletDescriptorByDeviceId(deviceId);

                return descriptor !== null && deps.hasReferralLink(descriptor) ? descriptor : null;
            },
            loadReferralKey,
            syncReferralAccount,
        }),
        joinReferralProgram: createJoinReferralProgram({
            ...actionDeps,
            syncReferralAccount,
            analytics: deps.analytics,
        }),
        deriveReferralKey: createDeriveReferralKey({ ...actionDeps, syncReferralAccount }),
        leaveReferralProgram: createLeaveReferralProgram({
            ...actionDeps,
            analytics: deps.analytics,
            referralApiFetch,
            removeReferralKeyFromSession: referralKeySessionCache.remove,
        }),
        dispose: referralKeySessionCache.dispose,
    };
};
