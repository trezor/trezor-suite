import { shallowEqual } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import { getNetworkType } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    isPending,
    isTrezorConnectBackendType,
    sortByBlockHeight,
} from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { isNotNullOrUndefined } from '@trezor/utils';

import { type AccountsRootState } from '../../accounts/accountsReducer';
import { selectAccountByKey } from '../../accounts/accountsSelectors';
import { type TransactionsRootState } from '../transactionsReducerTypes';
import {
    selectAccountTransactionsFetchStatus,
    selectAccountTransactionsWithNulls,
} from '../transactionsSelectors';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    TransactionsRootState & AccountsRootState
>();

type AccountTransfers = {
    transfers: WalletAccountTransaction[];
    oldestKnownBlockHeight: number | undefined;
    oldestKnownBlockTime: number | undefined;
    isComplete: boolean;
};

/**
 * Accounts of one network are merged by block height. Block heights of different chains cannot be
 * compared, so a list across networks is merged by the time of its transactions instead.
 */
export type AccountsTransactionsOrder = 'blockHeight' | 'time';

export const sortByBlockHeightThenTime = (
    a: Pick<WalletAccountTransaction, 'blockHeight' | 'blockTime'>,
    b: Pick<WalletAccountTransaction, 'blockHeight' | 'blockTime'>,
) => sortByBlockHeight(a, b) || (b.blockTime ?? 0) - (a.blockTime ?? 0);

/** Pending transactions first, then the newest; the block decides between two of one network. */
export const sortByTimeThenBlockHeight = (
    a: Pick<WalletAccountTransaction, 'blockHeight' | 'blockTime' | 'symbol'>,
    b: Pick<WalletAccountTransaction, 'blockHeight' | 'blockTime' | 'symbol'>,
) => {
    const isPendingA = (a.blockHeight ?? 0) <= 0;
    const isPendingB = (b.blockHeight ?? 0) <= 0;

    if (isPendingA !== isPendingB) return isPendingA ? -1 : 1;

    return (
        (b.blockTime ?? 0) - (a.blockTime ?? 0) ||
        (a.symbol === b.symbol ? sortByBlockHeight(a, b) : 0)
    );
};

export type AccountsTransactions = {
    transactions: WalletAccountTransaction[];
    confirmedCount: number;
    isComplete: boolean;
};

const COMPLETE_EMPTY_ACCOUNT: AccountTransfers = {
    transfers: [],
    oldestKnownBlockHeight: undefined,
    oldestKnownBlockTime: undefined,
    isComplete: true,
};

const isTransferOf = (transaction: WalletAccountTransaction, contractAddress: TokenAddress) => {
    const isEvm = getNetworkType(transaction.symbol) === 'ethereum';

    return transaction.tokens.some(token =>
        isEvm
            ? token.contract.toLowerCase() === contractAddress.toLowerCase()
            : token.contract === contractAddress,
    );
};

const selectAccountTransfers = createMemoizedSelector(
    [
        (state, accountKey: AccountKey, _contractAddress?: TokenAddress) => {
            const account = selectAccountByKey(state, accountKey);

            return account === null ? null : isTrezorConnectBackendType(account.backendType);
        },
        selectAccountTransactionsWithNulls,
        selectAccountTransactionsFetchStatus,
        (_state, _accountKey: AccountKey, contractAddress?: TokenAddress) => contractAddress,
    ],
    (isConnectAccount, stored, fetchStatus, contractAddress): AccountTransfers => {
        // A removed account has nothing left to load, so it must not keep the list loading.
        if (isConnectAccount === null) return COMPLETE_EMPTY_ACCOUNT;

        const isComplete = !isConnectAccount || !!fetchStatus?.areAllTransactionsLoaded;
        const firstGap = stored.findIndex(transaction => !transaction);
        const fetchedPages = fetchStatus?.fetchedPages;
        const knownLength = isComplete
            ? stored.length
            : Math.max(
                  firstGap === -1 ? stored.length : firstGap,
                  (fetchedPages?.count ?? 0) * (fetchedPages?.perPage ?? 0),
              );
        const transactions = stored.filter(isNotNullOrUndefined);
        const oldestKnownTransaction = stored
            .slice(0, knownLength)
            .filter(isNotNullOrUndefined)
            .filter(transaction => !isPending(transaction))
            .at(-1);

        return {
            transfers: contractAddress
                ? transactions.filter(transaction => isTransferOf(transaction, contractAddress))
                : transactions,
            oldestKnownBlockHeight: oldestKnownTransaction?.blockHeight,
            oldestKnownBlockTime: oldestKnownTransaction?.blockTime,
            isComplete,
        };
    },
);

// The whole state is an input, so this reruns on every store update. That stays cheap: each
// account's transfers are memoized on their own, and the shallow check keeps the result stable.
const selectAccountsTransfers = createMemoizedSelector(
    [
        (state: TransactionsRootState & AccountsRootState) => state,
        (_state, accountKeys: readonly AccountKey[], _contractAddress?: TokenAddress) =>
            accountKeys,
        (_state, _accountKeys: readonly AccountKey[], contractAddress?: TokenAddress) =>
            contractAddress,
    ],
    (state, accountKeys, contractAddress) =>
        accountKeys.map(accountKey => selectAccountTransfers(state, accountKey, contractAddress)),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

type MergeAccountsTransfersParams = {
    accounts: readonly AccountTransfers[];
    order: AccountsTransactionsOrder;
};

// An account still loading may hold anything at or below the oldest position it is known up to,
// so the list ends above the newest of those positions: the frontier.
const mergeAccountsTransfers = ({
    accounts,
    order,
}: MergeAccountsTransfersParams): AccountsTransactions => {
    const isOrderedByTime = order === 'time';
    const getPosition = ({
        blockHeight,
        blockTime,
    }: Pick<WalletAccountTransaction, 'blockHeight' | 'blockTime'>) =>
        (isOrderedByTime ? blockTime : blockHeight) ?? 0;

    const loading = accounts.filter(account => !account.isComplete);
    const frontier = Math.max(
        -Infinity,
        ...loading.map(
            account =>
                (isOrderedByTime ? account.oldestKnownBlockTime : account.oldestKnownBlockHeight) ??
                Infinity,
        ),
    );
    const transactions = accounts
        .flatMap(account => account.transfers)
        .filter(transaction => isPending(transaction) || getPosition(transaction) > frontier)
        .sort(isOrderedByTime ? sortByTimeThenBlockHeight : sortByBlockHeightThenTime);

    return {
        transactions: returnStableArrayIfEmpty(transactions),
        confirmedCount: transactions.filter(transaction => !isPending(transaction)).length,
        isComplete: loading.length === 0,
    };
};

export const selectAccountsTransactions = createMemoizedSelector(
    [
        selectAccountsTransfers,
        (
            _state,
            _accountKeys: readonly AccountKey[],
            _contractAddress?: TokenAddress,
            order: AccountsTransactionsOrder = 'blockHeight',
        ) => order,
    ],
    (accounts, order): AccountsTransactions => mergeAccountsTransfers({ accounts, order }),
);

type IsAccountsTransactionsPageReadyParams = {
    accountsTransactions: AccountsTransactions;
    page: number;
    perPage: number;
};

export const isAccountsTransactionsPageReady = ({
    accountsTransactions,
    page,
    perPage,
}: IsAccountsTransactionsPageReadyParams) =>
    accountsTransactions.isComplete || accountsTransactions.confirmedCount >= page * perPage;
