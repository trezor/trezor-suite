import { type Dispatch } from '@reduxjs/toolkit';

import { type AnalyticsDep } from '@suite-common/analytics';
import { type DeviceRootState } from '@suite-common/device';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import { type GetTrezorConnectDep } from '@trezor/connect-common';
import { toGetter } from '@trezor/dependency-injection';
import { type FetchDep } from '@trezor/type-utils';

import { createReferralApiFetch } from './api/createReferralApiFetch';
import {
    type ReferAFriendOperations,
    createReferAFriendOperations,
} from './createReferAFriendOperations';
import { createLoadReferralKey } from './key/createLoadReferralKey';
import { createReferralKeySessionCache } from './key/createReferralKeySessionCache';
import { createRetrieveReferralKeyFromDevice } from './key/createRetrieveReferralKeyFromDevice';
import { createSaveReferralKey } from './key/createSaveReferralKey';
import {
    selectEncryptedReferralKeyByWalletDescriptor,
    selectReferAFriendApiUrl,
} from './referAFriendSelectors';
import { type ReferAFriendRootState } from './referAFriendSlice';

export type ReferAFriend = ReferAFriendOperations;

export type ReferAFriendDep = { referAFriend: ReferAFriend };
export const injectReferAFriend = (services: ReferAFriendDep): ReferAFriendDep => ({
    referAFriend: services.referAFriend,
});

export type ReferAFriendCompositionRootDeps = {
    dispatch: Dispatch;
    getState: () => ReferAFriendRootState & DeviceRootState;
    getIsTorEnabled: () => boolean;
} & AnalyticsDep &
    PlatformEncryptionDep &
    GetTrezorConnectDep<'cipherKeyValue'> &
    FetchDep;

export const createReferAFriendCompositionRoot = (
    deps: ReferAFriendCompositionRootDeps,
): ReferAFriend => {
    const referralKeySessionCache = createReferralKeySessionCache();

    return createReferAFriendOperations({
        dispatch: deps.dispatch,
        getState: deps.getState,
        analytics: deps.analytics,
        referralApiFetch: createReferralApiFetch({
            fetch: deps.fetch,
            getReferAFriendApiUrl: toGetter(deps.getState, state =>
                selectReferAFriendApiUrl(state, deps.getIsTorEnabled()),
            ),
        }),
        retrieveReferralKeyFromDevice: createRetrieveReferralKeyFromDevice({
            getTrezorConnect: deps.getTrezorConnect,
        }),
        loadReferralKey: createLoadReferralKey({
            dispatch: deps.dispatch,
            getEncryptedReferralKey: toGetter(
                deps.getState,
                selectEncryptedReferralKeyByWalletDescriptor,
            ),
            platformEncryption: deps.platformEncryption,
            referralKeySessionCache,
        }),
        saveReferralKey: createSaveReferralKey({
            dispatch: deps.dispatch,
            platformEncryption: deps.platformEncryption,
            referralKeySessionCache,
        }),
        removeReferralKeyFromSession: referralKeySessionCache.remove,
    });
};
