import type { DeviceRootState } from '@suite-common/device';
import {
    type AccountsRootState,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type AccountDescriptorsRootState = AccountsRootState & DeviceRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<AccountDescriptorsRootState>();

export const selectVisibleAccountDescriptorsByNetworkSymbol = createMemoizedSelector(
    [selectVisibleDeviceAccountsByNetworkSymbol],
    accounts => accounts.map(({ descriptor }) => descriptor),
);
