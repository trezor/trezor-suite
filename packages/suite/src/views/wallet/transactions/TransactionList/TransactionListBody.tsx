import { type ReactNode, useMemo } from 'react';

import { type AccountsTransactionsOrder } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { groupSortedTransactionsByDate, groupTransactionsByDate } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { NoSearchResults } from './NoSearchResults';
import { SkeletonTransactionItem } from './SkeletonTransactionItem';
import { TransactionGroupedList } from './TransactionGroupedList';
import { PendingGroupHeader } from './TransactionsGroup/PendingGroupHeader';

type TransactionListBodyProps = {
    isLoading: boolean;
    hasNoSearchResults: boolean;
    pendingTxs: WalletAccountTransaction[];
    confirmedTxs: WalletAccountTransaction[];
    accounts: readonly Account[];
    /**
     * A list ordered by time comes sorted across its networks, and keeps that order. Any other
     * list is sorted by block height here.
     */
    order?: AccountsTransactionsOrder;
    customNoTransactions?: ReactNode;
    isAccountShown?: boolean;
    isBumpFeeAllowed?: boolean;
    onTransactionDetailOpen?: (transaction: WalletAccountTransaction) => void;
};

export const TransactionListBody = ({
    isLoading,
    hasNoSearchResults,
    pendingTxs,
    confirmedTxs,
    accounts,
    order = 'blockHeight',
    customNoTransactions,
    isAccountShown,
    isBumpFeeAllowed,
    onTransactionDetailOpen,
}: TransactionListBodyProps) => {
    const groupByDate = order === 'time' ? groupSortedTransactionsByDate : groupTransactionsByDate;
    const pendingTxsByDate = useMemo(
        () => groupByDate(pendingTxs, 'day'),
        [groupByDate, pendingTxs],
    );
    const confirmedTxsByDate = useMemo(
        () => groupByDate(confirmedTxs, 'day'),
        [groupByDate, confirmedTxs],
    );

    if (isLoading) {
        return (
            <Column gap={16}>
                <SkeletonTransactionItem />
                <SkeletonTransactionItem />
                <SkeletonTransactionItem />
            </Column>
        );
    }

    const isEmpty = confirmedTxs.length === 0 && pendingTxs.length === 0;

    return (
        <Column gap={40}>
            {hasNoSearchResults && <NoSearchResults />}
            {!hasNoSearchResults &&
                (customNoTransactions && isEmpty ? (
                    customNoTransactions
                ) : (
                    <>
                        {pendingTxs.length > 0 && (
                            <PendingGroupHeader txsCount={pendingTxs.length} />
                        )}
                        <TransactionGroupedList
                            transactionGroups={pendingTxsByDate}
                            accounts={accounts}
                            isPending={true}
                            isAccountShown={isAccountShown}
                            isBumpFeeAllowed={isBumpFeeAllowed}
                            onTransactionDetailOpen={onTransactionDetailOpen}
                        />
                        <TransactionGroupedList
                            transactionGroups={confirmedTxsByDate}
                            accounts={accounts}
                            isPending={false}
                            isAccountShown={isAccountShown}
                            isBumpFeeAllowed={isBumpFeeAllowed}
                            onTransactionDetailOpen={onTransactionDetailOpen}
                        />
                    </>
                ))}
        </Column>
    );
};
