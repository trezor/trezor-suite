import { type AccountKey } from '@suite-common/wallet-types';

import {
    type TronStakeRootState,
    type TronStakeState,
    type TronStakeTxReviewState,
    getInitialTronStakeSession,
} from './tronStakingReducer';
import { type TronFlow } from './tronStakingTypes';

export const selectTronStakeSession = (
    state: TronStakeRootState,
    accountKey: AccountKey,
    flow: TronFlow,
): TronStakeState =>
    state.wallet.tronStake.sessions[accountKey]?.[flow] ?? getInitialTronStakeSession(flow);

export const selectTronStakeTxReview = (state: TronStakeRootState): TronStakeTxReviewState =>
    state.wallet.tronStake.txReview;

export const selectTronStakeTxReviewSerializedTx = (state: TronStakeRootState) =>
    selectTronStakeTxReview(state).serializedTx;
