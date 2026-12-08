import { type HiddenAccountsRootState, selectSelectedDeviceHiddenAccountIds } from '@suite/account';
import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import { type DeviceRootState, selectDeviceStaticSessionId } from '@suite-common/device';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { filterOutHiddenAccountsIfAnyShown } from '@suite-common/suite-sync';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { filterReceiveAccounts } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

export type ReceiveAccountsByNetworkSymbolState = AccountsRootState &
    DeviceRootState &
    NetworksRootState &
    DebugRootState &
    HiddenAccountsRootState;

const createMemoizedSelector =
    createWeakMapSelector.withTypes<ReceiveAccountsByNetworkSymbolState>();

export const selectReceiveAccountsByNetworkSymbol = createMemoizedSelector(
    [
        selectAccounts,
        selectSelectedDeviceHiddenAccountIds,
        selectSupportedNetworkSymbols,
        selectDeviceStaticSessionId,
        selectIsDebugModeActive,
        (_state: ReceiveAccountsByNetworkSymbolState, symbol: NetworkSymbol | undefined) => symbol,
    ],
    (
        accounts,
        hiddenAccountIds,
        supportedNetworks,
        staticSessionId,
        isDebug,
        symbol,
    ): readonly Account[] => {
        if (symbol === undefined) {
            return returnStableArrayIfEmpty<Account>();
        }

        const receiveAccounts = filterReceiveAccounts({
            accounts,
            supportedNetworks,
            deviceState: staticSessionId ?? undefined,
            symbol,
            isDebug,
        });

        // Hidden accounts are offered only when the network has no other account to receive to.
        return returnStableArrayIfEmpty(
            filterOutHiddenAccountsIfAnyShown(receiveAccounts, hiddenAccountIds),
        );
    },
);
