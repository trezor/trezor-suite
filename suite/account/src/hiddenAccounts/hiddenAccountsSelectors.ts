import { type SuiteSettingsRootState, selectHasExperimentalFeature } from '@suite/settings';
import { type DeviceRootState } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    createHiddenAccountsSelectors,
    selectIsSuiteSyncEnabled,
} from '@suite-common/suite-sync';

export type HiddenAccountsRootState = SuiteSettingsRootState &
    WithSuiteSyncAndDeviceState &
    MessageSystemRootState &
    SuiteSyncDataRootState &
    DeviceRootState;

const selectHasHideAccountsFeature = selectHasExperimentalFeature('hide-accounts');

/** Hiding needs the experimental feature on, and Suite Sync on, which stores the hidden state. */
export const selectIsAccountHidingEnabled = (state: HiddenAccountsRootState) =>
    selectHasHideAccountsFeature(state) && selectIsSuiteSyncEnabled(state);

export const {
    selectHiddenAccountIds,
    selectSelectedDeviceHiddenAccountIds,
    selectIsAccountHidden,
    selectCanChangeAccountVisibility,
    selectAccountsWithoutHidden,
    selectPickableAccounts,
    selectSelectedDevicePickableAccounts,
} = createHiddenAccountsSelectors<HiddenAccountsRootState>(selectIsAccountHidingEnabled);
