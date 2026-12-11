import { useEffect, useReducer } from 'react';
import { useSelector } from 'react-redux';

import type {
    SignedStakingStep,
    StakingAmount,
    StakingCustomFee,
    StakingFeeLevelLabel,
    StakingOperation,
    StakingOperationOptions,
    StakingProductId,
} from '@suite-common/earn-staking-common';
import type { AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import type { PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { useCurrentRef, useDebouncedValue } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { broadcastStakingStepThunk } from '../engine/broadcastStakingStepThunk';
import { cancelStakingStepThunk } from '../engine/cancelStakingStepThunk';
import { composeStakingStepThunk } from '../engine/composeStakingStepThunk';
import { discardStakingSessionThunk } from '../engine/discardStakingSessionThunk';
import { planStakingOperationThunk } from '../engine/planStakingOperationThunk';
import { signStakingStepThunk } from '../engine/signStakingStepThunk';
import { toPrecomposedLevels } from '../fees/toPrecomposedLevels';
import type { StakingRootState } from '../state/stakingReducer';
import { type StakingSessionKey, getStakingSessionKey } from '../state/stakingSessionKey';
import { getStakingCurrentStep, selectStakingSession } from '../state/stakingSessionSelectors';
import {
    type StakingSessionStep,
    type StakingStepError,
    isStakingReviewStep,
} from '../state/stakingSessionStep';
import type { StakingSession } from '../state/stakingSessionsReducer';

export const STAKING_COMPOSE_DEBOUNCE_MS = 300;

const NO_OPTIONS: StakingOperationOptions = {};

const increment = (count: number) => count + 1;

type PlanInputs = {
    amount: StakingAmount | null;
    options: StakingOperationOptions;
    customFee: StakingCustomFee | undefined;
    stepOptions: StakingOperationOptions | undefined;
};

export type UseStakingOperationParams = {
    accountKey: AccountKey;
    productId: StakingProductId | null;
    operation: StakingOperation;
    /** Null for an operation without one: a withdrawal, a claim, a vote. */
    amount: StakingAmount | null;
    options?: StakingOperationOptions;
    customFee?: StakingCustomFee;
    stepOptions?: StakingOperationOptions;
    /** False while the form is invalid: nothing is planned or composed. */
    enabled?: boolean;
};

export type StakingOperationViewModel = {
    sessionKey: StakingSessionKey | null;
    session: StakingSession | null;
    step: StakingSessionStep | null;
    composedLevels: PrecomposedLevels | null;
    isComposing: boolean;
    error: StakingStepError | null;
    sign: (feeLevel: StakingFeeLevelLabel) => Promise<SignedStakingStep | null>;
    broadcast: () => Promise<{ txid: string } | null>;
    cancel: () => void;
    discard: () => void;
    retry: () => void;
};

export const useStakingOperation = ({
    accountKey,
    productId,
    operation,
    amount,
    options = NO_OPTIONS,
    customFee,
    stepOptions,
    enabled = true,
}: UseStakingOperationParams): StakingOperationViewModel => {
    const { dispatch } = useServices(injectDispatch);

    const sessionKey =
        productId === null ? null : getStakingSessionKey({ accountKey, productId, operation });
    const session = useSelector((state: StakingRootState) =>
        sessionKey === null ? null : selectStakingSession(state, sessionKey),
    );
    const step = session === null ? null : getStakingCurrentStep(session);
    const error = step?.error ?? null;

    // The inputs are compared by value, so a form that rebuilds its options object every render
    // does not replan; the effect reads the latest inputs once the debounced key changes.
    const planInputs: PlanInputs = { amount, options, customFee, stepOptions };
    const planInputsRef = useCurrentRef(planInputs);

    const planKey = useDebouncedValue(JSON.stringify(planInputs), {
        delay: STAKING_COMPOSE_DEBOUNCE_MS,
    });
    const [planAttempt, replan] = useReducer(increment, 0);

    useEffect(() => {
        if (!enabled || productId === null) return;

        let isCancelled = false;

        const run = async () => {
            const inputs = planInputsRef.current;

            const planned = await dispatch(
                planStakingOperationThunk({
                    accountKey,
                    productId,
                    operation,
                    amount: inputs.amount,
                    options: inputs.options,
                }),
            );

            if (isCancelled || !planStakingOperationThunk.fulfilled.match(planned)) {
                return;
            }

            await dispatch(
                composeStakingStepThunk({
                    sessionKey: planned.payload,
                    customFee: inputs.customFee,
                    options: inputs.stepOptions,
                }),
            );
        };

        void run();

        return () => {
            isCancelled = true;
        };
    }, [enabled, productId, accountKey, operation, planKey, planAttempt, planInputsRef, dispatch]);

    const composedLevels =
        step !== null && (step.status === 'composed' || isStakingReviewStep(step))
            ? toPrecomposedLevels(step.composed)
            : null;
    const isComposing =
        step?.status === 'pending' && step.composeAttemptId !== null && step.error === null;

    const sign = async (feeLevel: StakingFeeLevelLabel) => {
        if (sessionKey === null) return null;

        const result = await dispatch(signStakingStepThunk({ sessionKey, feeLevel }));

        if (!signStakingStepThunk.fulfilled.match(result)) {
            return null;
        }

        return result.payload;
    };

    const broadcast = async () => {
        if (sessionKey === null) return null;

        const result = await dispatch(broadcastStakingStepThunk({ sessionKey }));

        if (!broadcastStakingStepThunk.fulfilled.match(result)) {
            return null;
        }

        return result.payload;
    };

    const retry = () => replan();

    const cancel = () => {
        if (sessionKey === null) return;

        void dispatch(cancelStakingStepThunk({ sessionKey }));
    };

    const discard = () => {
        if (sessionKey === null) return;

        void dispatch(discardStakingSessionThunk({ sessionKey }));
    };

    return {
        sessionKey,
        session,
        step,
        composedLevels,
        isComposing,
        error,
        sign,
        broadcast,
        cancel,
        discard,
        retry,
    };
};
