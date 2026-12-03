import { openModal } from '@suite/modal';
import {
    type EarnAnalyticsStep,
    type EarnFlow,
    type EarnProvider,
} from '@suite-common/suite-types/src/staking';
import { stakeActions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

type OpenStakingFlowThunkParams = {
    flow: EarnFlow.Stake | EarnFlow.UpdateProvider;
    provider: EarnProvider;
    account: Account;
    analyticsStep: Extract<EarnAnalyticsStep, 'staking-dashboard' | 'staking-position'>;
};

// Starts a stake or a provider update with its intro. A Cardano flow drops the vote choice an
// earlier flow left, as a device disconnect leaves it, so the stake form seeds it again.
export const openStakingFlowThunk = createThunk<void, OpenStakingFlowThunkParams, void>(
    '@earn/openStakingFlow',
    ({ flow, provider, account, analyticsStep }, { dispatch }) => {
        if (account.networkType === 'cardano') {
            dispatch(stakeActions.clearAccountVotingDelegation());
        }

        dispatch(openModal({ type: 'earn-in-a-nutshell', flow, provider, account, analyticsStep }));
    },
);
