import { useStore } from 'react-redux';

import {
    type StakingRootState,
    selectStakingAnalyticsNavigateFrom,
} from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';

import { useReportStakingNavigation } from '../../staking/useReportStakingNavigation';

// Opens the staking of an account from the dashboard, reported with the staking state the account
// is in at that moment.
export const useOpenStakingOpportunity = () => {
    const { dispatch } = useServices(injectDispatch);
    const store = useStore<StakingRootState>();
    const reportStakingNavigation = useReportStakingNavigation();

    return (account: Account) => {
        reportStakingNavigation(
            selectStakingAnalyticsNavigateFrom(store.getState(), account),
            account.symbol,
        );
        dispatch(goToStakingPositionThunk({ accountKey: account.key }));
    };
};
