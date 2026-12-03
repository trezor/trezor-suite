import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { filterReceiveAccounts } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

export type ReceiveAccountsRootState = AccountsRootState &
    NetworksRootState &
    DeviceRootState &
    DebugRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<ReceiveAccountsRootState>();

// TEMPORARY(copy): packages/suite/src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/selectReceiveAccountsByNetworkSymbol.ts → @suite/trading
// TODO: @suite/debug is desktop-only; inject it per platform when the state moves to suite-common.
export const selectReceiveAccountsByNetworkSymbol = createMemoizedSelector(
    [
        selectAccounts,
        selectSupportedNetworkSymbols,
        state => selectSelectedDevice(state)?.state?.staticSessionId,
        selectIsDebugModeActive,
        (_state, symbol: NetworkSymbol | undefined) => symbol,
    ],
    (accounts, supportedNetworks, deviceState, isDebug, symbol) =>
        returnStableArrayIfEmpty(
            filterReceiveAccounts({ accounts, supportedNetworks, deviceState, symbol, isDebug }),
        ),
);
