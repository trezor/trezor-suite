import {
    type AssetAccount,
    type AssetTableState,
    selectDeviceAssetAccounts,
    selectHiddenAssetAccountKeySet,
    sumAssetAccounts,
} from '@suite-common/assets';
import {
    type WalletAssetKey,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectEvmAccountsByKey,
    selectVisibleDeviceAccountsMap,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    asAmountUnit,
    getFiatRateKey,
    isPositiveBalance,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { expandAccountKeys } from '#src/reducers/wallet/accountFolders';

const createSelector = createWeakMapSelector.withTypes<AssetTableState>();

// Build the index once for the wallet so each management row only reads its own holdings.
const selectHoldingsByAccount = createSelector(
    [selectDeviceAssetAccounts, selectHiddenAssetAccountKeySet, selectVisibleDeviceAccountsMap],
    (balances, hidden, accounts) => {
        const byAccount = new Map<AccountKey, AssetAccount[]>();
        for (const balance of balances) {
            if (hidden.has(balance.assetAccountKey) || !isPositiveBalance(balance.cryptoBalance))
                continue;
            const account = accounts.get(balance.accountKey);
            if (!account || account.failed) continue;

            const items = byAccount.get(balance.accountKey);
            if (items) items.push(balance);
            else byAccount.set(balance.accountKey, [balance]);
        }

        return byAccount;
    },
);

const selectFolderHoldings = createSelector(
    [
        selectHoldingsByAccount,
        selectVisibleDeviceAccountsMap,
        selectEvmAccountsByKey,
        (_state: AssetTableState, keys: readonly AccountKey[] | AccountKey) => keys,
    ],
    (byAccount, accounts, groups, keys) => {
        const accountKeys = expandAccountKeys(typeof keys === 'string' ? [keys] : keys, groups);
        const holdings = new Map<WalletAssetKey, [AssetAccount, ...AssetAccount[]]>();

        for (const key of accountKeys) {
            for (const balance of byAccount.get(key) ?? []) {
                const holders = holdings.get(balance.assetKey);
                if (holders) holders.push(balance);
                else holdings.set(balance.assetKey, [balance]);
            }
        }

        return {
            holdings,
            hasFailedAccounts: accountKeys.some(key => accounts.get(key)?.failed),
        };
    },
);

export const selectAccountFolderAssets = createSelector(
    [selectFolderHoldings, selectCurrentFiatRates, selectBaseCurrency],
    ({ holdings, hasFailedAccounts }, rates, currency) => {
        const assets = [...holdings.values()]
            .map(holders => {
                const { assetKey, networkSymbol, contractAddress } = holders[0];
                const rate =
                    rates?.[getFiatRateKey(networkSymbol, currency, contractAddress)]?.rate;
                const amount = asAmountUnit(sumAssetAccounts(holders).cryptoBalance);

                return {
                    assetKey,
                    networkSymbol,
                    contractAddress,
                    amount,
                    fiatBalance: toFiatCurrency({ amount, rate }),
                    rate,
                    holders,
                };
            })
            .toSorted((left, right) => {
                if (right.fiatBalance === null) return left.fiatBalance === null ? 0 : -1;
                if (left.fiatBalance === null) return 1;

                return right.fiatBalance.comparedTo(left.fiatBalance) ?? 0;
            });

        const priced = assets.filter(asset => asset.fiatBalance !== null);
        const isApproximate = hasFailedAccounts || priced.length !== assets.length;
        const total =
            isApproximate && priced.length === 0
                ? undefined
                : priced.reduce((sum, asset) => sum.plus(asset.fiatBalance ?? 0), new BigNumber(0));

        return { assets, total, isApproximate, hasFailedAccounts };
    },
);

export type AccountFolderAsset = ReturnType<typeof selectAccountFolderAssets>['assets'][number];
