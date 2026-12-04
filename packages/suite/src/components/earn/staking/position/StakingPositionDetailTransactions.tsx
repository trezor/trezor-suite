import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { selectStakingPositionTransactions } from '@suite-common/earn-staking';
import {
    fetchAllTransactionsForAccountThunk,
    selectAccountTransactionsWithNulls,
    selectAreAllTransactionsLoaded,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TransactionList } from '#src/views/wallet/transactions/TransactionList/TransactionList';

import { useStakingPositionDetail } from './useStakingPositionDetail';

export const StakingPositionDetailTransactions = () => {
    const { dispatch } = useServices(injectDispatch);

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

    // The staking history spans the whole account history, not the pages the account loaded.
    useEffect(() => {
        dispatch(fetchAllTransactionsForAccountThunk({ accountKey, noLoading: true }));
    }, [accountKey, dispatch]);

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
            customTotalItems={stakeTransactions.length}
            customHeading={<Translation id="TR_STAKING_TRANSACTIONS" />}
            isExportable={false}
            isTxFilteringEnabled={false}
        />
    );
};
