import { type Dispatch } from '@reduxjs/toolkit';

import { type AnalyticsDep } from '@suite-common/analytics';
import {
    type DeviceRootState,
    selectStandardWalletByDeviceId,
    selectStandardWalletDescriptorByDeviceId,
} from '@suite-common/device';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import { type GetTrezorConnectDep } from '@trezor/connect-common';
import { toGetter } from '@trezor/dependency-injection';
import { type FetchDep } from '@trezor/type-utils';

import { createReferralApiFetch } from './api/createReferralApiFetch';
import { createDeriveReferralKey } from './createDeriveReferralKey';
import {
    type FetchReferralAccount,
    createFetchReferralAccount,
} from './createFetchReferralAccount';
import {
    type FetchReferralProgram,
    createFetchReferralProgram,
} from './createFetchReferralProgram';
import { createJoinReferralProgram } from './createJoinReferralProgram';
import { createLeaveReferralProgram } from './createLeaveReferralProgram';
import { createObtainReferralKey } from './createObtainReferralKey';
import { createSyncReferralAccount } from './createSyncReferralAccount';
import { createLoadReferralKey } from './key/createLoadReferralKey';
import { createReferralKeySessionCache } from './key/createReferralKeySessionCache';
import { createRetrieveReferralKeyFromDevice } from './key/createRetrieveReferralKeyFromDevice';
import { createSaveReferralKey } from './key/createSaveReferralKey';
import {
    selectDoesReferralRecordExistForWalletDescriptor,
    selectEncryptedReferralKeyByWalletDescriptor,
    selectReferAFriendApiUrl,
} from './referAFriendSelectors';
import { type ReferAFriendRootState } from './referAFriendSlice';
import { type ReferralAction, type ReferralStandardWallet } from './referralAction';

export type ReferAFriend = {
    fetchReferralProgram: FetchReferralProgram;
    fetchReferralAccount: FetchReferralAccount;
    joinReferralProgram: ReferralAction;
    deriveReferralKey: ReferralAction;
    leaveReferralProgram: ReferralAction;
};

export type ReferAFriendDep = { referAFriend: ReferAFriend };
export const injectReferAFriend = (services: ReferAFriendDep): ReferAFriendDep => ({
    referAFriend: services.referAFriend,
});

type ReferAFriendCompositionRoot = ReferAFriend & {
    dispose: () => void;
};

export type ReferAFriendCompositionRootDeps = {
    dispatch: Dispatch;
    getState: () => ReferAFriendRootState & DeviceRootState;
    getIsTorEnabled: () => boolean;
} & AnalyticsDep &
    PlatformEncryptionDep &
    GetTrezorConnectDep<'cipherKeyValue'> &
    FetchDep;

// Both resolve from the same standard wallet instance, so they are null together.
const selectReferralStandardWallet = (
    state: DeviceRootState,
    deviceId: string,
): ReferralStandardWallet | null => {
    const device = selectStandardWalletByDeviceId(state, deviceId);
    const walletDescriptor = selectStandardWalletDescriptorByDeviceId(state, deviceId);

    return device === null || walletDescriptor === null ? null : { device, walletDescriptor };
};

const selectLinkedWalletDescriptor = (
    state: ReferAFriendRootState & DeviceRootState,
    deviceId: string,
) => {
    const descriptor = selectStandardWalletDescriptorByDeviceId(state, deviceId);

    return descriptor !== null &&
        selectDoesReferralRecordExistForWalletDescriptor(state, descriptor)
        ? descriptor
        : null;
};

export const createReferAFriendCompositionRoot = (
    deps: ReferAFriendCompositionRootDeps,
): ReferAFriendCompositionRoot => {
    const referralKeySessionCache = createReferralKeySessionCache();

    const referralApiFetch = createReferralApiFetch({
        fetch: deps.fetch,
        getReferAFriendApiUrl: toGetter(deps.getState, state =>
            selectReferAFriendApiUrl(state, deps.getIsTorEnabled()),
        ),
    });
    const keyStorageDeps = {
        dispatch: deps.dispatch,
        platformEncryption: deps.platformEncryption,
        referralKeySessionCache,
    };
    const loadReferralKey = createLoadReferralKey({
        ...keyStorageDeps,
        getEncryptedReferralKey: toGetter(
            deps.getState,
            selectEncryptedReferralKeyByWalletDescriptor,
        ),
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
    const actionDeps = {
        dispatch: deps.dispatch,
        getReferralStandardWallet: toGetter(deps.getState, selectReferralStandardWallet),
        obtainReferralKey,
    };

    return {
        fetchReferralProgram: createFetchReferralProgram({
            dispatch: deps.dispatch,
            referralApiFetch,
        }),
        fetchReferralAccount: createFetchReferralAccount({
            dispatch: deps.dispatch,
            getLinkedWalletDescriptor: toGetter(deps.getState, selectLinkedWalletDescriptor),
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
