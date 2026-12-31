import { type RegionsRootState, selectIsRegionRestricted } from '@suite/regions';
import {
    type TronFlow,
    type TronStakeRootState,
    selectTronStakeSession,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

export const selectTronStakeFlowStep = (
    state: TronStakeRootState & RegionsRootState,
    accountKey: AccountKey,
    flow: TronFlow,
) => {
    const { step, isSubmitting, pendingTxid, error } = selectTronStakeSession(
        state,
        accountKey,
        flow,
    );

    // A confirmed freeze finishes the restricted flow. Keep a vote already submitted
    // visible, including any error, and let an open session resume if the restriction lifts.
    if (
        flow === 'stake' &&
        step === 'vote' &&
        !isSubmitting &&
        !pendingTxid &&
        !error &&
        selectIsRegionRestricted(state)
    ) {
        return 'complete';
    }

    return step;
};
