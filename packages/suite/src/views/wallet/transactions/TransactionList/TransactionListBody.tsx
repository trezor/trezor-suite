import { type ReactNode, useMemo } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { groupTransactionsByDate } from '@suite-common/wallet-utils';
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
    symbol: WalletAccountTransaction['symbol'];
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
    symbol,
    customNoTransactions,
    isAccountShown,
    isBumpFeeAllowed,
    onTransactionDetailOpen,
}: TransactionListBodyProps) => {
    const pendingTxsByDate = useMemo(
        () => groupTransactionsByDate(pendingTxs, 'day'),
        [pendingTxs],
    );
    const confirmedTxsByDate = useMemo(
        () => groupTransactionsByDate(confirmedTxs, 'day'),
        [confirmedTxs],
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
                            symbol={symbol}
                            accounts={accounts}
                            isPending={true}
                            isAccountShown={isAccountShown}
                            isBumpFeeAllowed={isBumpFeeAllowed}
                            onTransactionDetailOpen={onTransactionDetailOpen}
                        />
                        <TransactionGroupedList
                            transactionGroups={confirmedTxsByDate}
                            symbol={symbol}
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
