import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useDebounce } from 'react-use';

import {
    type AccountsTransactionsOrder,
    sortByBlockHeightThenTime,
    sortByTimeThenBlockHeight,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import {
    type SelectAccountLabelsForSearchState,
    selectAccountsLabelsForSearch,
} from '#src/selectors/suite/selectAccountLabelsForSearch';
import {
    type TransactionFilter,
    isTransactionSearchActive,
    searchAccountTransactions,
} from '#src/utils/wallet/transactionFilters';

import { createTransactionAccountFinder } from './createTransactionAccountFinder';

const SEARCH_DEBOUNCE_MS = 200;

const NO_FILTERS: readonly TransactionFilter[] = [];

type SearchResult = {
    isReady: boolean;
    transactions: readonly WalletAccountTransaction[];
};

const NO_SEARCH_RESULT: SearchResult = { isReady: false, transactions: [] };

const groupTransactionsByAccountKey = (
    accounts: readonly Account[],
    transactions: readonly WalletAccountTransaction[],
) => {
    const findTransactionAccount = createTransactionAccountFinder(accounts);

    return transactions.reduce((groups, transaction) => {
        const accountKey = findTransactionAccount(transaction)?.key;

        if (accountKey === undefined) return groups;

        const group = groups.get(accountKey);

        if (group) {
            group.push(transaction);
        } else {
            groups.set(accountKey, [transaction]);
        }

        return groups;
    }, new Map<AccountKey, WalletAccountTransaction[]>());
};

type UseTransactionSearchParams = {
    accounts: readonly Account[];
    transactions: readonly WalletAccountTransaction[];
    searchQuery: string;
    filters?: readonly TransactionFilter[];
    /** The order of `transactions`, which the results keep. */
    order?: AccountsTransactionsOrder;
};

/**
 * What of `transactions` the filters and `searchQuery` leave, each account searched with its own
 * labels.
 */
export const useTransactionSearch = ({
    accounts,
    transactions,
    searchQuery,
    filters = NO_FILTERS,
    order = 'blockHeight',
}: UseTransactionSearchParams) => {
    const isSearching = isTransactionSearchActive(filters, searchQuery);
    const [searchResult, setSearchResult] = useState(NO_SEARCH_RESULT);
    const accountLabels = useSelector((state: SelectAccountLabelsForSearchState) =>
        selectAccountsLabelsForSearch(state, accounts),
    );

    useDebounce(
        () => {
            if (!isSearching) {
                setSearchResult(NO_SEARCH_RESULT);

                return;
            }

            const transactionsByAccountKey = groupTransactionsByAccountKey(accounts, transactions);
            const now = Date.now();
            const results = accounts
                .flatMap((account, index) => {
                    const labels = accountLabels[index];
                    const accountTransactions = transactionsByAccountKey.get(account.key);

                    return labels === undefined || accountTransactions === undefined
                        ? []
                        : searchAccountTransactions({
                              account,
                              transactions: accountTransactions,
                              labels,
                              filters,
                              searchQuery,
                              now,
                          });
                })
                .sort(order === 'time' ? sortByTimeThenBlockHeight : sortByBlockHeightThenTime);

            setSearchResult({ isReady: true, transactions: results });
        },
        SEARCH_DEBOUNCE_MS,
        [transactions, accounts, accountLabels, searchQuery, filters, isSearching, order],
    );

    // Until the first results of a search come in, the list stays as it was.
    return isSearching && searchResult.isReady ? searchResult.transactions : transactions;
};
