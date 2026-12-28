import type { AccountsRootState } from '@suite-common/wallet-core';
import { createThunk } from '@trezor/redux-utils';

import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import type { StakingEngineRejection } from './stakingEngineRejection';
import { type StakingRootState, stakingActions } from '../state/stakingReducer';
import type { StakingSessionKey } from '../state/stakingSessionKey';
import { selectStakingStepContext } from '../state/stakingSessionSelectors';
import type { StakingSigningAttempt } from '../state/stakingSessionStep';

type ExpireStakingStepParams = {
    sessionKey: StakingSessionKey;
    attempt: StakingSigningAttempt;
};

export type ExpireStakingStepThunkState = StakingRootState & AccountsRootState;

// Returns a signed step whose deadline passed to composed, so it can be signed again. Signing and
// broadcast expire a step themselves; this is for a surface that wants a new signature in place
// of the expired one without asking for a push.
export const expireStakingStepThunk = createThunk<
    void,
    ExpireStakingStepParams,
    { state: ExpireStakingStepThunkState; rejectValue: StakingEngineRejection }
>(
    `${STAKING_ENGINE_ACTION_PREFIX}/expireStakingStep`,
    ({ sessionKey, attempt }, { dispatch, getState, rejectWithValue }) => {
        const stepContext = selectStakingStepContext(getState(), sessionKey);

        if (!stepContext.success) {
            return rejectWithValue(stepContext.rejection);
        }

        const { session, step } = stepContext.context;

        if (step.status !== 'signed') {
            return rejectWithValue('step-not-ready');
        }

        if (
            attempt.sessionId !== session.id ||
            attempt.stepId !== step.id ||
            attempt.attemptId !== step.attemptId
        ) {
            return rejectWithValue('attempt-superseded');
        }

        if (step.expiresAt === null || step.expiresAt > Date.now()) {
            return rejectWithValue('step-not-ready');
        }

        dispatch(
            stakingActions.stepExpired({ sessionKey, stepId: step.id, attemptId: step.attemptId }),
        );
    },
);
