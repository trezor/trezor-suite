import { useEffect } from 'react';

import { fetchAllTransactionsForAccountThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { StakingPositionDetailTransactions } from './StakingPositionDetailTransactions';
import { SolanaStakingHistory } from './solana/SolanaStakingHistory';
import { useStakingPositionDetail } from './useStakingPositionDetail';

export const StakingPositionDetailHistory = () => {
    const { dispatch } = useServices(injectDispatch);
    const { account, descriptor } = useStakingPositionDetail();

    useEffect(() => {
        dispatch(fetchAllTransactionsForAccountThunk({ accountKey: account.key, noLoading: true }));
    }, [account.key, dispatch]);

    return descriptor.networkType === 'solana' ? (
        <SolanaStakingHistory />
    ) : (
        <StakingPositionDetailTransactions />
    );
};
