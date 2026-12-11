import {
    type StakingAmount,
    type StakingOperation,
    type StakingOperationOptions,
    type StakingProductId,
    type StakingStep,
    assertStakingPlan,
} from '@suite-common/earn-staking-common';
import type { QueryClientDep } from '@suite-common/react-query';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { getWeakRandomId } from '@trezor/utils';

import { callStakingAdapter, warnStakingAdapterFailure } from './callStakingAdapter';
import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import type { StakingEngineRejection } from './stakingEngineRejection';
import type { StakingDep } from '../stakingServices';
import { getCachedStakingProductInfo } from '../state/stakingProductInfoQuery';
import { type StakingRootState, stakingActions } from '../state/stakingReducer';
import { selectStakingPosition, selectStakingProductDescriptor } from '../state/stakingSelectors';
import { type StakingSessionKey, getStakingSessionKey } from '../state/stakingSessionKey';
import {
    selectIsStakingSessionActive,
    selectStakingSession,
} from '../state/stakingSessionSelectors';
import type { StakingSessionStep } from '../state/stakingSessionStep';
import type { StakingSession } from '../state/stakingSessionsReducer';

const STAKING_SESSION_ID_LENGTH = 10;

const toPendingStep = (step: StakingStep): StakingSessionStep => ({
    id: step.id,
    kind: step.kind,
    awaitConfirmation: step.awaitConfirmation,
    review: step.review,
    error: null,
    status: 'pending',
    composeAttemptId: null,
    stepOptions: null,
});

type PlanStakingOperationParams = {
    accountKey: AccountKey;
    productId: StakingProductId;
    operation: StakingOperation;
    amount: StakingAmount | null;
    options: StakingOperationOptions;
    planKey?: string;
};

export type PlanStakingOperationThunkState = StakingRootState & AccountsRootState;

export type PlanStakingOperationThunkDeps = WithServices<StakingDep & QueryClientDep>;

export const planStakingOperationThunk = createThunk<
    StakingSessionKey,
    PlanStakingOperationParams,
    {
        state: PlanStakingOperationThunkState;
        extra: PlanStakingOperationThunkDeps;
        rejectValue: StakingEngineRejection;
        /** The adapter's code when it could not plan, as a product refusing an amount. */
        rejectedMeta: { code: string | null };
        /** The session the plan started, so a caller can tell it from one started after. */
        fulfilledMeta: { sessionId: string };
    }
>(
    `${STAKING_ENGINE_ACTION_PREFIX}/planStakingOperation`,
    async (
        { accountKey, productId, operation, amount, options, planKey },
        { dispatch, getState, extra, rejectWithValue, fulfillWithValue, signal },
    ) => {
        const reject = (rejection: StakingEngineRejection, code: string | null = null) =>
            rejectWithValue(rejection, { code });

        const account = selectAccountByKey(getState(), accountKey);

        if (account === null) {
            return reject('account-not-found');
        }

        const descriptor = selectStakingProductDescriptor(getState(), productId);

        if (descriptor === null) {
            return reject('product-not-found');
        }

        if (descriptor.networkSymbol !== account.symbol) {
            return reject('product-network-mismatch');
        }

        const position = selectStakingPosition(getState(), accountKey, productId);
        const availableOperations: readonly StakingOperation[] = position?.operations ?? ['stake'];

        if (
            !descriptor.operations.includes(operation) ||
            !availableOperations.includes(operation)
        ) {
            return reject('operation-not-available');
        }

        const sessionKey = getStakingSessionKey({ accountKey, productId, operation });

        if (selectIsStakingSessionActive(getState(), sessionKey)) {
            return reject('session-active');
        }

        const adapter = extra.services.staking.stakingProductRepository.get(productId);

        const productInfo = getCachedStakingProductInfo(extra.services.queryClient, productId);

        const createdAt = Date.now();

        const planned = await callStakingAdapter(() =>
            adapter.planOperation({
                account,
                position,
                operation,
                options,
                amount,
                productInfo,
            }),
        );

        if (!planned.success) {
            warnStakingAdapterFailure(`${operation} plan`, planned);

            return reject('adapter-failed', planned.code);
        }

        assertStakingPlan(planned.payload);

        if (signal.aborted) {
            return reject('attempt-superseded');
        }

        if (selectIsStakingSessionActive(getState(), sessionKey)) {
            return reject('session-active');
        }

        if (selectAccountByKey(getState(), accountKey) === null) {
            return reject('account-not-found');
        }

        const session: StakingSession = {
            id: getWeakRandomId(STAKING_SESSION_ID_LENGTH),
            key: sessionKey,
            accountKey,
            plan: planned.payload,
            planKey: planKey ?? null,
            steps: planned.payload.steps.map(toPendingStep),
            createdAt,
        };

        dispatch(stakingActions.sessionStarted({ session }));

        if (selectStakingSession(getState(), sessionKey)?.id !== session.id) {
            return reject('attempt-superseded');
        }

        return fulfillWithValue(sessionKey, { sessionId: session.id });
    },
);
