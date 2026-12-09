import { type DeviceRootState } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    createHiddenAccountsSelectors,
    getIsAccountHidden,
    selectIsSuiteSyncEnabled,
} from '@suite-common/suite-sync';
import { type AccountsRootState, selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import {
    type SettingsSliceRootState,
    selectIsExperimentalFeatureEnabled,
} from '@suite-native/settings';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type NativeHiddenAccountsRootState = SettingsSliceRootState &
    WithSuiteSyncAndDeviceState &
    MessageSystemRootState &
    SuiteSyncDataRootState &
    DeviceRootState;

/** Hiding needs the experimental feature on, and Suite Sync on, which stores the hidden state. */
export const selectIsAccountHidingEnabled = (state: NativeHiddenAccountsRootState) =>
    selectIsExperimentalFeatureEnabled(state, 'hide-accounts') && selectIsSuiteSyncEnabled(state);

export const {
    selectHiddenAccountIds,
    selectSelectedDeviceHiddenAccountIds,
    selectIsAccountHidden,
    selectCanChangeAccountVisibility,
    selectAccountsWithoutHidden,
    selectPickableAccounts,
    selectSelectedDevicePickableAccounts,
} = createHiddenAccountsSelectors<NativeHiddenAccountsRootState>(selectIsAccountHidingEnabled);

const createMemoizedSelector = createWeakMapSelector.withTypes<
    NativeHiddenAccountsRootState & AccountsRootState
>();

export const selectSelectedDeviceHiddenAccountCount = createMemoizedSelector(
    [selectVisibleDeviceAccounts, selectSelectedDeviceHiddenAccountIds],
    (accounts, hiddenAccountIds) =>
        hiddenAccountIds.size === 0
            ? 0
            : accounts.filter(account => getIsAccountHidden(account, hiddenAccountIds)).length,
);
