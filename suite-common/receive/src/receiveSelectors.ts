import { type DeviceRootState } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import {
    aggregateTradeableAssetBalances,
    selectTradeableAssetBalances,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectAllAccountsToList,
    selectAllSuccessfulAccountsToList,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectDeviceSupportedNetworks,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type ReceiveScopeRootState = AccountsRootState &
    DeviceRootState &
    NetworksRootState &
    FiatRatesRootState &
    WalletSettingsRootState;

const createSelector = createWeakMapSelector.withTypes<ReceiveScopeRootState>();

const selectAllowedReceiveAccounts = createSelector(
    [
        selectAllSuccessfulAccountsToList,
        (_state: ReceiveScopeRootState, keys: readonly AccountKey[]) => keys,
    ],
    (accounts, keys) => {
        const allowed = new Set(keys);
        const destinations = accounts.filter(
            account => allowed.has(account.key) && account.accountType !== 'coinjoin',
        );

        return {
            accounts: destinations,
            networks: Array.from(new Set(destinations.map(account => account.symbol))),
        };
    },
);

const selectRestrictedScope = createSelector(
    [selectAllowedReceiveAccounts, selectCurrentFiatRates, selectBaseCurrency],
    (scope, fiatRates, baseCurrency) => ({
        ...scope,
        balances: aggregateTradeableAssetBalances({
            accounts: scope.accounts,
            fiatRates,
            baseCurrency,
        }),
    }),
);

const selectWalletScope = createSelector(
    [selectAllAccountsToList, selectDeviceSupportedNetworks, selectTradeableAssetBalances],
    (accounts, networks, balances) => ({ accounts, networks, balances }),
);

export const selectReceiveScope = (state: ReceiveScopeRootState, keys?: readonly AccountKey[]) =>
    keys === undefined ? selectWalletScope(state) : selectRestrictedScope(state, keys);
