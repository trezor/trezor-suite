import { type AnalyticsDep } from '@suite-common/analytics';
import {
    type DeviceRootState,
    selectStandardWalletByDeviceId,
    selectStandardWalletDescriptorByDeviceId,
} from '@suite-common/device';
import { toGetter } from '@trezor/dependency-injection';

import { type ReferralApiFetchDep } from './api/createReferralApiFetch';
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
import { type ObtainReferralKeyDeps, createObtainReferralKey } from './createObtainReferralKey';
import { createSyncReferralAccount } from './createSyncReferralAccount';
import { selectDoesReferralRecordExistForWalletDescriptor } from './referAFriendSelectors';
import { type ReferAFriendRootState } from './referAFriendSlice';
import {
    type ReferralAction,
    type ReferralDispatchDep,
    type ReferralStandardWallet,
    type RemoveReferralKeyFromSessionDep,
} from './referralAction';

export type ReferAFriendOperationsDeps = AnalyticsDep &
    ReferralDispatchDep &
    ReferralApiFetchDep &
    ObtainReferralKeyDeps &
    RemoveReferralKeyFromSessionDep & {
        getState: () => ReferAFriendRootState & DeviceRootState;
    };

export type ReferAFriendOperations = {
    fetchReferralProgram: FetchReferralProgram;
    fetchReferralAccount: FetchReferralAccount;
    joinReferralProgram: ReferralAction;
    deriveReferralKey: ReferralAction;
    leaveReferralProgram: ReferralAction;
};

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

export const createReferAFriendOperations = (
    deps: ReferAFriendOperationsDeps,
): ReferAFriendOperations => {
    const syncReferralAccount = createSyncReferralAccount(deps);
    const actionDeps = {
        dispatch: deps.dispatch,
        getReferralStandardWallet: toGetter(deps.getState, selectReferralStandardWallet),
        obtainReferralKey: createObtainReferralKey(deps),
    };

    return {
        fetchReferralProgram: createFetchReferralProgram(deps),
        fetchReferralAccount: createFetchReferralAccount({
            dispatch: deps.dispatch,
            getLinkedWalletDescriptor: toGetter(deps.getState, selectLinkedWalletDescriptor),
            loadReferralKey: deps.loadReferralKey,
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
            referralApiFetch: deps.referralApiFetch,
            removeReferralKeyFromSession: deps.removeReferralKeyFromSession,
        }),
    };
};
