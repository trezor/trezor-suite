import { shallowEqual } from 'react-redux';

import { selectIsSpecificCoinDefinitionKnown } from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type FiatRatesRootState,
    type PhishingRootState,
    type TransactionsRootState,
    type WalletAssetKey,
    selectIsAccountTransactionPhishing,
    selectTransactions,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isNftToken, isPositiveBalance } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { isNotNullOrUndefined } from '@trezor/utils';

import {
    type AssetAccount,
    type AssetAccountsRootState,
    selectDeviceAssetAccounts,
} from './assetAccountsSelectors';
import {
    type AssetTableState,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from './homeAssetTableSelectors';

export type AssetDetailState = AssetAccountsRootState &
    TransactionsRootState &
    FiatRatesRootState &
    PhishingRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetDetailState>();

const hasAccountToken = (account: Account, tokenContract: TokenAddress) =>
    account.tokens?.some(token => token.contract === tokenContract && !isNftToken(token)) ?? false;

const selectNetworkSymbolParam = (_state: AssetDetailState, networkSymbol: NetworkSymbol) =>
    networkSymbol;

const selectTokenContractParam = (
    _state: AssetDetailState,
    _networkSymbol: NetworkSymbol,
    tokenContract?: TokenAddress,
) => tokenContract;

const getAccountsOfAsset = (
    assetAccounts: readonly AssetAccount[],
    networkSymbol: NetworkSymbol,
    tokenContract: TokenAddress | undefined,
) =>
    assetAccounts.filter(
        assetAccount =>
            assetAccount.networkSymbol === networkSymbol &&
            assetAccount.contractAddress === tokenContract,
    );

export const selectWalletAssetCandidateAccounts = createMemoizedSelector(
    [selectVisibleDeviceAccountsByNetworkSymbol, selectTokenContractParam],
    (accounts, tokenContract) =>
        returnStableArrayIfEmpty(
            accounts.filter(
                account =>
                    !account.failed &&
                    (tokenContract === undefined || hasAccountToken(account, tokenContract)),
            ),
        ),
);

export const selectWalletAssetCandidateAccountKeys = createMemoizedSelector(
    [selectWalletAssetCandidateAccounts],
    (accounts): readonly AccountKey[] =>
        returnStableArrayIfEmpty(accounts.map(account => account.key)),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

// A listed token may be an unsolicited airdrop or address poisoning, so an emptied one counts only with a genuine
// transfer, or for a recognized token with none of its transfers loaded. A genuine transfer older than loaded
// poisoning ones is missed, as token info carries no transfer count to tell the history is incomplete.
export const selectWalletAssetAccountKeys = createMemoizedSelector(
    [
        selectWalletAssetCandidateAccounts,
        selectDeviceAssetAccounts,
        selectTransactions,
        selectIsAccountTransactionPhishing,
        selectIsSpecificCoinDefinitionKnown,
        selectNetworkSymbolParam,
        selectTokenContractParam,
    ],
    (
        accounts,
        assetAccounts,
        transactionsByAccount,
        isAccountTransactionPhishing,
        isSpecificCoinDefinitionKnown,
        networkSymbol,
        tokenContract,
    ): readonly AccountKey[] => {
        const holdingAccountKeys = new Set(
            getAccountsOfAsset(assetAccounts, networkSymbol, tokenContract).map(
                assetAccount => assetAccount.accountKey,
            ),
        );

        const getTokenTransfers = (account: Account, contract: TokenAddress) =>
            (transactionsByAccount[account.key] ?? [])
                .filter(isNotNullOrUndefined)
                .filter(transaction =>
                    transaction.tokens.some(token => token.contract === contract),
                );

        const isAssetAccount = (account: Account) => {
            if (tokenContract === undefined || holdingAccountKeys.has(account.key)) return true;

            const tokenTransfers = getTokenTransfers(account, tokenContract);

            return (
                (isSpecificCoinDefinitionKnown && tokenTransfers.length === 0) ||
                tokenTransfers.some(
                    transaction => !isAccountTransactionPhishing(account.key, transaction),
                )
            );
        };

        return returnStableArrayIfEmpty(
            accounts.filter(isAssetAccount).map(account => account.key),
        );
    },
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectWalletAssetHistoryAccounts = createMemoizedSelector(
    [selectWalletAssetCandidateAccounts, selectWalletAssetAccountKeys],
    (accounts, accountKeys): readonly Account[] => {
        const historyAccountKeys = new Set(accountKeys);

        return returnStableArrayIfEmpty(
            accounts.filter(account => historyAccountKeys.has(account.key)),
        );
    },
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

// Holding is read from the asset accounts, as the asset's balance is: a coin staked outside the
// account's balance still counts as held.
export const selectWalletAssetHoldingAccounts = createMemoizedSelector(
    [
        selectWalletAssetCandidateAccounts,
        selectDeviceAssetAccounts,
        selectNetworkSymbolParam,
        selectTokenContractParam,
    ],
    (accounts, assetAccounts, networkSymbol, tokenContract): readonly Account[] => {
        const holdingAccountKeys = new Set(
            getAccountsOfAsset(assetAccounts, networkSymbol, tokenContract)
                .filter(assetAccount => isPositiveBalance(assetAccount.cryptoBalance))
                .map(assetAccount => assetAccount.accountKey),
        );

        return returnStableArrayIfEmpty(
            accounts.filter(account => holdingAccountKeys.has(account.key)),
        );
    },
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectWalletAssetAccountKeysCount = (
    state: AssetDetailState,
    networkSymbol: NetworkSymbol,
    tokenContract?: TokenAddress,
) => selectWalletAssetAccountKeys(state, networkSymbol, tokenContract).length;

export const selectWalletAccountKeysByAssetKey = (
    state: AssetDetailState & AssetTableState,
    assetKey: WalletAssetKey,
): readonly AccountKey[] => {
    const networkSymbol = selectListedWalletAssetNetworkSymbol(state, assetKey);

    return networkSymbol === undefined
        ? returnStableArrayIfEmpty([])
        : selectWalletAssetAccountKeys(
              state,
              networkSymbol,
              selectListedWalletAssetContractAddress(state, assetKey),
          );
};

export const selectWalletAccountsCountByAssetKey = (
    state: AssetDetailState & AssetTableState,
    assetKey: WalletAssetKey,
) => selectWalletAccountKeysByAssetKey(state, assetKey).length;
