import { useEffect, useInsertionEffect, useReducer, useRef, useState } from 'react';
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
import {
    type AccountsRootState,
    type FeesRootState,
    selectAccountByKey,
    selectNetworkFeeStatus,
    selectRawNetworkFeeInfo,
    updateFeeInfoThunk,
    useFetchFeesOnce,
    useRefetchFees,
} from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import type { PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { useCurrentRef, useDebouncedValue } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { broadcastStakingStepThunk } from '../engine/broadcastStakingStepThunk';
import { cancelStakingStepThunk } from '../engine/cancelStakingStepThunk';
import {
    composeStakingStepThunk,
    hasAccountStaleFeeLevel,
} from '../engine/composeStakingStepThunk';
import { discardStakingSessionThunk } from '../engine/discardStakingSessionThunk';
import { planStakingOperationThunk } from '../engine/planStakingOperationThunk';
import { type StakingSignRequest, signStakingStepThunk } from '../engine/signStakingStepThunk';
import type { StakingEngineRejection } from '../engine/stakingEngineRejection';
import { toPrecomposedLevels } from '../fees/toPrecomposedLevels';
import { selectStakingAccountPositionEntry } from '../state/stakingAccountSelectors';
import type { StakingRootState } from '../state/stakingReducer';
import { type StakingSessionKey, getStakingSessionKey } from '../state/stakingSessionKey';
import { getStakingCurrentStep, selectStakingSession } from '../state/stakingSessionSelectors';
import {
    type StakingSessionStep,
    type StakingSigningAttempt,
    type StakingStepError,
    isStakingReviewStep,
} from '../state/stakingSessionStep';
import {
    type StakingSession,
    isStakingSessionActive,
    isStakingSessionFinished,
} from '../state/stakingSessionsReducer';

export const STAKING_COMPOSE_DEBOUNCE_MS = 300;

const NO_OPTIONS: StakingOperationOptions = {};

const SUPERSEDED_REJECTIONS: readonly StakingEngineRejection[] = [
    'attempt-superseded',
    'session-replaced',
];

const increment = (count: number) => count + 1;

// An account update replaces the account object, so its identity tells one state from the next.
const accountRevisions = new WeakMap<object, number>();
let lastAccountRevision = 0;

const getAccountRevision = (account: object) => {
    const known = accountRevisions.get(account);

    if (known !== undefined) return known;

    lastAccountRevision += 1;
    accountRevisions.set(account, lastAccountRevision);

    return lastAccountRevision;
};

export type StakingOperationError = {
    kind: StakingStepError['kind'] | 'plan-failed';
    rejection: StakingEngineRejection | null;
    code: string | null;
};

export type StakingSignOutcome =
    | { success: true; signed: SignedStakingStep; attempt: StakingSigningAttempt }
    | { success: false; rejection: StakingEngineRejection };

export type StakingBroadcastOutcome =
    { success: true; txid: string } | { success: false; rejection: StakingEngineRejection };

type PlanFailure = {
    requestKey: string;
    rejection: StakingEngineRejection | null;
    code: string | null;
};

type ComposeFailure = {
    requestKey: string;
    refusal: StakingEngineRejection | null;
};

type SettledPlan = {
    sessionKey: StakingSessionKey;
    planKey: string | null;
    sessionId: string | null;
};

type PlanRequest = {
    planKey: string;
    abort: () => void;
};

type Draft = {
    key: string;
    revision: number;
};

type CommittedDraft = {
    revision: number;
    signableQuote: string | null;
    isMounted: boolean;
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
    /**
     * Null while it does not reflect the inputs, unless a step is under way or the form saw the
     * session through and is disabled since.
     */
    session: StakingSession | null;
    step: StakingSessionStep | null;
    composedLevels: PrecomposedLevels | null;
    /** True from an input or rate change until the plan and the compose that follow it settle. */
    isComposing: boolean;
    error: StakingOperationError | null;
    signRequest: StakingSignRequest | null;
    sign: (feeLevel: StakingFeeLevelLabel) => Promise<StakingSignOutcome>;
    broadcast: (attempt: StakingSigningAttempt) => Promise<StakingBroadcastOutcome>;
    cancel: () => void;
    discard: () => void;
    /**
     * Plans again after a plan failure or a step that failed on chain, composes the current step
     * again otherwise.
     */
    retryPreparation: () => void;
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
    const storedSession = useSelector((state: StakingRootState) =>
        sessionKey === null ? null : selectStakingSession(state, sessionKey),
    );

    const isSessionActive = storedSession !== null && isStakingSessionActive(storedSession);

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const networkSymbol = account?.symbol;
    const feeStatus = useSelector((state: FeesRootState) =>
        selectNetworkFeeStatus(state, networkSymbol),
    );
    const feeLevels = useSelector(
        (state: FeesRootState) => selectRawNetworkFeeInfo(state, networkSymbol)?.levels,
    );

    const positionKey = useSelector((state: StakingRootState) => {
        const position = selectStakingAccountPositionEntry(state, accountKey)?.position;

        return position === undefined
            ? null
            : JSON.stringify({ balances: position.balances, details: position.details });
    });

    // The rates are fetched when the form is enabled and refreshed while it stays enabled.
    useFetchFeesOnce({ networkSymbol, isDisabled: !enabled });
    useRefetchFees({ networkSymbol, isDisabled: !enabled });

    // Preloaded rates are the defaults the app starts with: the step is composed once the
    // network's own arrive, or once fetching them failed, and again whenever the rates change.
    const isWaitingForRates =
        feeStatus === null || feeStatus === 'preloaded' || feeStatus === 'loading';

    // Every change of the form's inputs starts a new draft, also one back to earlier values. A
    // callback acts only for the draft of the render that created it.
    const draftKey = JSON.stringify({
        sessionKey,
        amount,
        options,
        customFee,
        stepOptions,
        enabled,
    });
    const [draft, setDraft] = useState<Draft>({ key: draftKey, revision: 0 });

    if (draft.key !== draftKey) {
        setDraft({ key: draftKey, revision: draft.revision + 1 });
    }

    const draftRevision = draft.key === draftKey ? draft.revision : draft.revision + 1;

    const planInputs = { amount, options };
    const planInputsRef = useCurrentRef(planInputs);

    const livePlanKey = `${sessionKey}|${JSON.stringify(planInputs)}`;
    const debouncedPlanKey = useDebouncedValue(livePlanKey, { delay: STAKING_COMPOSE_DEBOUNCE_MS });

    const [planAttempt, replan] = useReducer(increment, 0);
    const [composeAttempt, recompose] = useReducer(increment, 0);

    const [settledPlan, setSettledPlan] = useState<SettledPlan | null>(null);
    const [planFailure, setPlanFailure] = useState<PlanFailure | null>(null);
    const [discardedRevision, setDiscardedRevision] = useState<number | null>(null);
    const [planningKey, setPlanningKey] = useState<string | null>(null);
    const [settledComposeAttempt, setSettledComposeAttempt] = useState(0);
    const [composeFailure, setComposeFailure] = useState<ComposeFailure | null>(null);
    const [endedComposeKey, setEndedComposeKey] = useState<string | null>(null);
    const [composingKey, setComposingKey] = useState<string | null>(null);

    const planRequestRef = useRef<PlanRequest | null>(null);
    const committedDraftRef = useRef<CommittedDraft | null>(null);

    const planAttemptKey = `${livePlanKey}|${planAttempt}`;
    const failedPlan = planFailure?.requestKey === planAttemptKey ? planFailure : null;

    const ownPlan = settledPlan?.sessionKey === sessionKey ? settledPlan : null;
    const takenOverPlan =
        ownPlan === null && isSessionActive && sessionKey !== null
            ? { sessionKey, planKey: storedSession.planKey, sessionId: storedSession.id }
            : null;
    const currentPlan = ownPlan ?? takenOverPlan;

    const isOwnSession =
        currentPlan !== null &&
        storedSession !== null &&
        currentPlan.sessionId === storedSession.id;
    const isPlanSettled = isOwnSession && currentPlan.planKey === livePlanKey;

    const isSessionReplaced =
        currentPlan?.planKey === livePlanKey &&
        storedSession !== null &&
        !isOwnSession &&
        planningKey !== planAttemptKey;

    const isPlanPending =
        enabled &&
        sessionKey !== null &&
        !isSessionActive &&
        discardedRevision !== draftRevision &&
        !isPlanSettled &&
        !isSessionReplaced &&
        failedPlan === null;

    const planRequestKey =
        isPlanPending && debouncedPlanKey === livePlanKey ? planAttemptKey : null;

    // A finished operation may leave the form's inputs out of bounds, as a stake of most of the
    // balance does: the session the form saw through stays its result while the form is disabled.
    const isOwnResult =
        !enabled && storedSession !== null && isStakingSessionFinished(storedSession);

    const session =
        isOwnSession &&
        (isSessionActive || isOwnResult || (enabled && isPlanSettled && failedPlan === null))
            ? storedSession
            : null;

    const step = session === null ? null : getStakingCurrentStep(session);

    // The chain moved away from what the step was prepared for, as a composed level, a compose or a
    // signing reported. Before any step of the session is done, its plan may be stale too: the step
    // is not composed again from it, and the form plans anew from the refreshed position.
    const isStepAccountStale =
        (step?.status === 'composed' && hasAccountStaleFeeLevel(step.composed)) ||
        step?.error?.isAccountStale === true;
    const hasDoneStep = session?.steps.some(({ status }) => status === 'done') ?? false;
    const isPlanStale = isStepAccountStale && !hasDoneStep;

    const isStepComposed =
        step !== null && (step.status === 'composed' || isStakingReviewStep(step));

    // Omitted step options keep those of the step's last quote, as when resuming a vote, also
    // once a compose failed.
    const savedStepOptions = step !== null && 'stepOptions' in step ? step.stepOptions : null;
    const composeInputs = {
        customFee,
        stepOptions: stepOptions ?? savedStepOptions ?? NO_OPTIONS,
    };
    const composeInputsRef = useCurrentRef(composeInputs);

    const liveComposeKey = JSON.stringify(composeInputs);

    const debouncedComposeKey = useDebouncedValue(liveComposeKey, {
        delay: STAKING_COMPOSE_DEBOUNCE_MS,
    });

    const accountRevision = account === null ? null : getAccountRevision(account);

    const inputsKey = JSON.stringify({
        inputs: composeInputs,
        rates: feeLevels ?? null,
        // A step composed on the account before an update, as the next step of a plan right after
        // the confirmation, is composed again once the update lands.
        account: accountRevision,
    });

    const composeTargetKey =
        enabled &&
        session !== null &&
        !(isPlanStale && step?.status === 'pending') &&
        (step?.status === 'pending' || step?.status === 'composed')
            ? `${session.id}|${step.id}|${inputsKey}|${composeAttempt}`
            : null;

    const failedCompose =
        composeTargetKey !== null && composeFailure?.requestKey === composeTargetKey
            ? composeFailure
            : null;
    const isComposedForInputs = step?.status === 'composed' && step.inputsKey === inputsKey;

    const isComposeInFlight =
        step?.status === 'pending'
            ? step.composeAttemptId !== null && step.error === null
            : step?.status === 'composed' &&
              step.composeAttemptId !== null &&
              step.composeAttemptId !== step.quoteId;

    const isOwnComposeEnded = composeTargetKey !== null && endedComposeKey === composeTargetKey;
    const isQuoteTakenOver =
        isOwnComposeEnded &&
        step?.status === 'composed' &&
        !isComposedForInputs &&
        !isComposeInFlight;
    const isComposeAbandoned =
        isOwnComposeEnded &&
        step?.status === 'pending' &&
        step.error === null &&
        !isComposeInFlight;

    const isComposeSettled =
        failedCompose !== null ||
        (isComposedForInputs && (settledComposeAttempt >= composeAttempt || isOwnComposeEnded)) ||
        isQuoteTakenOver ||
        (isOwnComposeEnded && step?.status === 'pending' && step.error !== null);

    // The form's own compose of the target stays requested until its outcome is recorded, even
    // once the step it stored settles the form, so the request is never cut off mid-dispatch.
    const isOwnComposeRunning = composeTargetKey !== null && composingKey === composeTargetKey;
    const isComposePending =
        composeTargetKey !== null && (!isComposeSettled || isOwnComposeRunning);

    const composeRequestKey =
        isComposePending && debouncedComposeKey === liveComposeKey && !isWaitingForRates
            ? composeTargetKey
            : null;
    const isComposing = isPlanPending || isComposePending;

    const isSignable =
        enabled && isComposedForInputs && !isComposing && failedCompose?.refusal == null;

    const signRequest: StakingSignRequest | null =
        isSignable && sessionKey !== null && session !== null && step?.status === 'composed'
            ? { sessionKey, sessionId: session.id, stepId: step.id, quoteId: step.quoteId }
            : null;

    const signableQuote =
        signRequest === null
            ? null
            : `${signRequest.sessionId}|${signRequest.stepId}|${signRequest.quoteId}`;

    // Insertion effects run before any layout effect of the commit, so a callback kept from an
    // earlier draft is refused even from a layout effect of the same commit.
    useInsertionEffect(() => {
        committedDraftRef.current = { revision: draftRevision, signableQuote, isMounted: true };

        return () => {
            committedDraftRef.current = {
                revision: draftRevision,
                signableQuote,
                isMounted: false,
            };
        };
    });

    const stalePositionKeyRef = useRef<string | null | undefined>(undefined);

    const takenOverPlanKey = takenOverPlan?.planKey ?? null;
    const takenOverSessionId = takenOverPlan?.sessionId ?? null;

    useEffect(() => {
        if (sessionKey === null || takenOverSessionId === null) return;

        setSettledPlan({ sessionKey, planKey: takenOverPlanKey, sessionId: takenOverSessionId });
    }, [sessionKey, takenOverPlanKey, takenOverSessionId]);

    // The compose this form waited for was abandoned and nothing composes the step: compose it.
    useEffect(() => {
        if (isComposeAbandoned) recompose();
    }, [isComposeAbandoned]);

    // A stale step waits for the account or its position to refresh, then plans anew, or, once a
    // step of the session is done and stays, composes the current step again.
    const refreshKey = `${positionKey}|${accountRevision}`;

    useEffect(() => {
        if (!isStepAccountStale) {
            stalePositionKeyRef.current = undefined;

            return;
        }

        if (stalePositionKeyRef.current === undefined) {
            stalePositionKeyRef.current = refreshKey;

            return;
        }

        if (stalePositionKeyRef.current === refreshKey) return;

        stalePositionKeyRef.current = undefined;

        if (hasDoneStep) {
            recompose();
        } else {
            setSettledPlan(null);
            replan();
        }
    }, [isStepAccountStale, hasDoneStep, refreshKey]);

    useEffect(() => {
        if (planRequestKey === null || productId === null || sessionKey === null) return;

        setPlanningKey(planRequestKey);

        const inputs = planInputsRef.current;
        const request = dispatch(
            planStakingOperationThunk({
                accountKey,
                productId,
                operation,
                amount: inputs.amount,
                options: inputs.options,
                planKey: livePlanKey,
            }),
        );

        planRequestRef.current = { planKey: livePlanKey, abort: () => request.abort() };

        let isCancelled = false;

        void request.then(planned => {
            if (isCancelled) return;

            setPlanningKey(null);

            if (planStakingOperationThunk.fulfilled.match(planned)) {
                setSettledPlan({
                    sessionKey,
                    planKey: livePlanKey,
                    sessionId: planned.meta.sessionId,
                });
                setPlanFailure(null);

                return;
            }

            if (!planStakingOperationThunk.rejected.match(planned)) return;

            if (planned.meta.aborted) return;

            const rejection = planned.payload;

            if (rejection !== undefined && isArrayMember(rejection, SUPERSEDED_REJECTIONS)) {
                setSettledPlan({ sessionKey, planKey: livePlanKey, sessionId: null });

                return;
            }

            setPlanFailure(
                rejection === 'adapter-failed'
                    ? {
                          requestKey: planRequestKey,
                          rejection: null,
                          code: planned.meta.code ?? null,
                      }
                    : { requestKey: planRequestKey, rejection: rejection ?? null, code: null },
            );
        });

        return () => {
            isCancelled = true;
            request.abort();
            setPlanningKey(current => (current === planRequestKey ? null : current));
        };
    }, [
        planRequestKey,
        livePlanKey,
        sessionKey,
        productId,
        accountKey,
        operation,
        planInputsRef,
        dispatch,
    ]);

    useEffect(() => {
        if (composeRequestKey === null || sessionKey === null) return;

        setComposingKey(composeRequestKey);

        const inputs = composeInputsRef.current;
        const request = dispatch(
            composeStakingStepThunk({
                sessionKey,
                customFee: inputs.customFee,
                stepOptions: inputs.stepOptions,
                inputsKey,
            }),
        );

        void request.then(composedStep => {
            if (composeStakingStepThunk.rejected.match(composedStep) && composedStep.meta.aborted) {
                return;
            }

            setComposingKey(current => (current === composeRequestKey ? null : current));

            if (composeStakingStepThunk.fulfilled.match(composedStep)) {
                setSettledComposeAttempt(composeAttempt);
                setEndedComposeKey(composeRequestKey);
                setComposeFailure(null);

                return;
            }

            const rejection = composedStep.payload;

            if (rejection !== undefined && isArrayMember(rejection, SUPERSEDED_REJECTIONS)) {
                setEndedComposeKey(composeRequestKey);

                return;
            }

            setComposeFailure({
                requestKey: composeRequestKey,
                refusal: rejection === 'adapter-failed' ? null : (rejection ?? null),
            });
        });

        return () => {
            request.abort();
            setComposingKey(current => (current === composeRequestKey ? null : current));
        };
    }, [composeRequestKey, sessionKey, inputsKey, composeAttempt, composeInputsRef, dispatch]);

    const composedLevels = isStepComposed ? toPrecomposedLevels(step.composed) : null;

    const getError = (): StakingOperationError | null => {
        if (failedPlan !== null) {
            return { kind: 'plan-failed', rejection: failedPlan.rejection, code: failedPlan.code };
        }

        if (isSessionReplaced) {
            return { kind: 'plan-failed', rejection: 'session-replaced', code: null };
        }

        if (isComposing) return null;

        if (isQuoteTakenOver) {
            return { kind: 'compose-failed', rejection: 'attempt-superseded', code: null };
        }

        if (failedCompose?.refusal != null) {
            return { kind: 'compose-failed', rejection: failedCompose.refusal, code: null };
        }

        return step?.error == null
            ? null
            : { kind: step.error.kind, code: step.error.code, rejection: null };
    };

    const sign = async (feeLevel: StakingFeeLevelLabel): Promise<StakingSignOutcome> => {
        if (signRequest === null) {
            return { success: false, rejection: 'step-not-ready' };
        }

        const committedDraft = committedDraftRef.current;

        if (
            committedDraft?.isMounted !== true ||
            committedDraft.revision !== draftRevision ||
            committedDraft.signableQuote !== signableQuote
        ) {
            return { success: false, rejection: 'attempt-superseded' };
        }

        const result = await dispatch(signStakingStepThunk({ ...signRequest, feeLevel }));

        if (signStakingStepThunk.fulfilled.match(result)) {
            return { success: true, signed: result.payload, attempt: result.meta.attempt };
        }

        const rejection = signStakingStepThunk.rejected.match(result) ? result.payload : undefined;

        return { success: false, rejection: rejection ?? 'adapter-failed' };
    };

    const broadcast = async (attempt: StakingSigningAttempt): Promise<StakingBroadcastOutcome> => {
        if (sessionKey === null) {
            return { success: false, rejection: 'session-not-found' };
        }

        const result = await dispatch(broadcastStakingStepThunk({ sessionKey, attempt }));

        if (!broadcastStakingStepThunk.fulfilled.match(result)) {
            return { success: false, rejection: result.payload ?? 'adapter-failed' };
        }

        return { success: true, txid: result.payload.txid };
    };

    const retryPreparation = () => {
        // A step that failed on chain ends its session: nothing of it can be composed again.
        if (session === null || isPlanStale || step?.status === 'failed') {
            setDiscardedRevision(null);
            setSettledPlan(null);
            replan();
        } else {
            // A retry of a failed compose fetches the rates once more, whatever the table held; the
            // step is composed once the fetch settles.
            if (
                networkSymbol !== undefined &&
                step?.status === 'pending' &&
                step.error?.kind === 'compose-failed'
            ) {
                void dispatch(updateFeeInfoThunk({ networkSymbol }));
            }

            recompose();
        }
    };

    const cancel = () => {
        if (
            sessionKey === null ||
            session === null ||
            step === null ||
            !isStakingReviewStep(step)
        ) {
            return;
        }

        const attempt = { sessionId: session.id, stepId: step.id, attemptId: step.attemptId };

        void dispatch(cancelStakingStepThunk({ sessionKey, attempt }));
    };

    const discard = () => {
        if (sessionKey === null || committedDraftRef.current?.revision !== draftRevision) return;

        if (planRequestRef.current?.planKey === livePlanKey) {
            planRequestRef.current.abort();
        }

        setDiscardedRevision(draftRevision);

        if (isOwnSession) {
            void dispatch(discardStakingSessionThunk({ sessionKey, sessionId: storedSession.id }));
        }
    };

    return {
        sessionKey,
        session,
        step,
        composedLevels,
        isComposing,
        error: getError(),
        signRequest,
        sign,
        broadcast,
        cancel,
        discard,
        retryPreparation,
    };
};
