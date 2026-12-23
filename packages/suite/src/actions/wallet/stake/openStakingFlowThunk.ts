import { openModal } from '@suite/modal';
import {
    type EarnAnalyticsStep,
    type EarnFlow,
    type EarnProvider,
} from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

type OpenStakingFlowThunkParams = {
    flow: EarnFlow.Stake | EarnFlow.UpdateProvider;
    provider: EarnProvider;
    account: Account;
    analyticsStep: Extract<EarnAnalyticsStep, 'staking-dashboard' | 'staking-position'>;
};

// Starts a stake or a provider update with its intro.
export const openStakingFlowThunk = createThunk<void, OpenStakingFlowThunkParams, void>(
    '@earn/openStakingFlow',
    ({ flow, provider, account, analyticsStep }, { dispatch }) => {
        dispatch(openModal({ type: 'earn-in-a-nutshell', flow, provider, account, analyticsStep }));
    },
);
