import { PORTFOLIO_TRACKER_DEVICE_STATE } from '@suite-common/device';
import {
    type AccountsRootState,
    selectAccountsByNetworkAndDeviceState,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { isSameImportedDescriptor } from './descriptorChecksum';

const createMemoizedSelector = createWeakMapSelector.withTypes<AccountsRootState>();

/**
 * The account an import of `descriptor` updates instead of adding a new one. The import always
 * adds to the portfolio tracker, so this looks there and not at the selected device.
 */
export const selectPortfolioTrackerAccountByDescriptorAndNetworkSymbol = createMemoizedSelector(
    [
        (state: AccountsRootState, _descriptor: string, symbol: NetworkSymbol) =>
            selectAccountsByNetworkAndDeviceState(state, PORTFOLIO_TRACKER_DEVICE_STATE, symbol),
        (_state: AccountsRootState, descriptor: string) => descriptor,
    ],
    (accounts, descriptor) =>
        accounts.find(account => isSameImportedDescriptor(account.descriptor, descriptor)),
);
