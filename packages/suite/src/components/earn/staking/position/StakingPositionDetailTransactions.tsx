import { type ReactElement, useMemo } from 'react';

import { Translation } from '@suite/intl';
import { selectStakingPositionTransactions } from '@suite-common/earn-staking';
import {
    selectAccountTransactionsWithNulls,
    selectAreAllTransactionsLoaded,
} from '@suite-common/wallet-core';
import { isPending } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TransactionList } from '#src/views/wallet/transactions/TransactionList/TransactionList';

import { useStakingPositionDetail } from './useStakingPositionDetail';

type StakingPositionDetailTransactionsProps = {
    actions?: ReactElement;
};

export const StakingPositionDetailTransactions = ({
    actions,
}: StakingPositionDetailTransactionsProps) => {
    const { account, descriptor } = useStakingPositionDetail();
    const accountKey = account.key;

    const areAllTransactionsLoaded = useSelector(
        state => selectAreAllTransactionsLoaded(state, accountKey) ?? false,
    );
    const allTransactions = useSelector(state =>
        selectAccountTransactionsWithNulls(state, accountKey),
    );
    const stakeTransactions = useSelector(state =>
        selectStakingPositionTransactions(state, accountKey, descriptor.id),
    );

    // The list adds the pending transactions to the total itself, as to
    // account.history.total, so it is given the confirmed ones alone.
    const confirmedStakeTransactionsCount = useMemo(
        () => stakeTransactions.filter(transaction => !isPending(transaction)).length,
        [stakeTransactions],
    );

    if (stakeTransactions.length === 0) {
        return null;
    }

    return (
        <TransactionList
            key={accountKey}
            areAllTransactionsLoaded={areAllTransactionsLoaded}
            allTransactions={allTransactions}
            account={account}
            transactions={stakeTransactions}
            symbol={account.symbol}
            isLoading={!areAllTransactionsLoaded}
            customTotalItems={confirmedStakeTransactionsCount}
            customHeading={<Translation id="TR_STAKING_TRANSACTIONS" />}
            customActions={actions}
            isExportable={false}
            isTxFilteringEnabled={false}
            isSearchable={false}
        />
    );
};
