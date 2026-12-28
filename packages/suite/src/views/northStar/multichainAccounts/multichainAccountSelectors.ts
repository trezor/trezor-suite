import {
    type AssetTableState,
    selectDeviceAssetAccounts,
    selectHiddenAssetAccountKeySet,
} from '@suite-common/assets';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import {
    selectAllAccountsToList,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectEnabledSupportedNetworks,
    selectLastWeekFiatRates,
} from '@suite-common/wallet-core';
import { type CryptoBaseCurrencyPair, type Rate } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import {
    type MultichainAccountPreferencesRootState,
    selectEffectiveMultichainAccountPreferences,
} from './multichainAccountPreferences';
import {
    type MultichainAccount,
    type MultichainAccountId,
    type MultichainAsset,
    type MultichainAssetKey,
    type MultichainTotals,
} from './multichainAccountTypes';
import {
    type RateLookup,
    calculateMultichainTotals,
    groupMultichainAccounts,
} from './multichainAccountUtils';

export type MultichainAccountsRootState = AssetTableState & MultichainAccountPreferencesRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<MultichainAccountsRootState>();

const toRateLookup =
    (
        rates: Record<CryptoBaseCurrencyPair, Rate> | undefined,
        baseCurrencyCode: BaseCurrencyCode,
    ): RateLookup =>
    (networkSymbol: NetworkSymbol, contractAddress: TokenAddress | undefined) =>
        rates?.[getFiatRateKey(networkSymbol, baseCurrencyCode, contractAddress)]?.rate;

const selectShownHoldings = createMemoizedSelector(
    [selectDeviceAssetAccounts, selectHiddenAssetAccountKeySet],
    (assetAccounts, hiddenKeys) =>
        assetAccounts.filter(({ assetAccountKey }) => !hiddenKeys.has(assetAccountKey)),
);

/** Every multi-chain account of the selected wallet, archived ones included. */
export const selectAllMultichainAccounts = createMemoizedSelector(
    [
        selectDeviceStaticSessionId,
        selectAllAccountsToList,
        selectShownHoldings,
        selectEffectiveMultichainAccountPreferences,
        selectEnabledSupportedNetworks,
        selectCurrentFiatRates,
        selectLastWeekFiatRates,
        selectBaseCurrency,
    ],
    (
        deviceState,
        accounts,
        holdings,
        preferences,
        networkOrder,
        rates,
        weekAgoRates,
        baseCurrencyCode,
    ): MultichainAccount[] =>
        groupMultichainAccounts({
            deviceState: deviceState ?? undefined,
            accounts,
            holdings,
            preferences,
            networkOrder,
            getRate: toRateLookup(rates, baseCurrencyCode),
            getWeekAgoRate: toRateLookup(weekAgoRates, baseCurrencyCode),
        }),
);

export const selectMultichainAccounts = createMemoizedSelector(
    [selectAllMultichainAccounts],
    (accounts): MultichainAccount[] =>
        returnStableArrayIfEmpty(accounts.filter(({ isArchived }) => !isArchived)),
);

export const selectArchivedMultichainAccounts = createMemoizedSelector(
    [selectAllMultichainAccounts],
    (accounts): MultichainAccount[] =>
        returnStableArrayIfEmpty(accounts.filter(({ isArchived }) => isArchived)),
);

export const selectMultichainAccountIds = createMemoizedSelector(
    [selectMultichainAccounts],
    (accounts): MultichainAccountId[] => returnStableArrayIfEmpty(accounts.map(({ id }) => id)),
);

const selectMultichainAccountsById = createMemoizedSelector(
    [selectAllMultichainAccounts],
    accounts => new Map(accounts.map(account => [account.id, account])),
);

export const selectMultichainAccountById = (
    state: MultichainAccountsRootState,
    id: MultichainAccountId | undefined,
): MultichainAccount | undefined =>
    id === undefined ? undefined : selectMultichainAccountsById(state).get(id);

const selectMultichainAssetsByKey = createMemoizedSelector(
    [selectAllMultichainAccounts],
    accounts =>
        new Map(accounts.flatMap(({ assets }) => assets.map(asset => [asset.key, asset] as const))),
);

export const selectMultichainAssetByKey = (
    state: MultichainAccountsRootState,
    key: MultichainAssetKey | undefined,
): MultichainAsset | undefined =>
    key === undefined ? undefined : selectMultichainAssetsByKey(state).get(key);

/** The total balance on Home: by construction the sum of the listed accounts' totals. */
export const selectMultichainTotals = createMemoizedSelector(
    [selectMultichainAccounts],
    (accounts): MultichainTotals =>
        calculateMultichainTotals(accounts.flatMap(({ assets }) => assets)),
);

export const selectNextMultichainAccountIndex = createMemoizedSelector(
    [selectAllMultichainAccounts],
    accounts => accounts.reduce((next, { index }) => Math.max(next, index + 1), 0),
);

/** Which multi-chain account a network account belongs to, for labelling transactions. */
export const selectMultichainAccountByAccountKey = createMemoizedSelector(
    [selectAllMultichainAccounts],
    accounts =>
        new Map(
            accounts.flatMap(account =>
                account.allAccountKeys.map(accountKey => [accountKey, account] as const),
            ),
        ),
);
