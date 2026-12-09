import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type AccountKey, type FormState, type TronResourceType } from '@suite-common/wallet-types';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    TRON_FLOWS,
    TRON_FLOW_STEPS,
    type TronFlow,
    type TronStakeError,
    type TronStakeStepId,
} from './tronStakingTypes';
import { type SerializedTx } from '../../send/sendFormTypes';

export const TRON_STAKE_PREFIX = '@suite-common/wallet-core/tron-stake';

export type TronStakeFreezeResult = { amount: string; resourceType: TronResourceType };

export type TronStakeSubmittedAmount = { amount: string; resourceType?: TronResourceType };

export type TronStakeState = {
    step: TronStakeStepId;
    isSubmitting: boolean;
    error: TronStakeError | null;
    pendingTxid: string | null;
    freeze: TronStakeFreezeResult | null;
    submitted: TronStakeSubmittedAmount | null;
};

export type TronStakeTxReviewState = {
    precomposedTx?: PrecomposedTransactionFinal;
    precomposedForm?: FormState;
    serializedTx?: SerializedTx;
    accountKey?: AccountKey;
};

export type TronStakeSessionsState = Record<AccountKey, Partial<Record<TronFlow, TronStakeState>>>;

export type TronStakeReducerState = {
    sessions: TronStakeSessionsState;
    txReview: TronStakeTxReviewState;
};

export type TronStakeRootState = {
    wallet: {
        tronStake: TronStakeReducerState;
    };
};

export const createTronStakeSession = (flow: TronFlow): TronStakeState => ({
    step: TRON_FLOW_STEPS[flow][0],
    isSubmitting: false,
    error: null,
    pendingTxid: null,
    freeze: null,
    submitted: null,
});

const initialTronStakeSessions = Object.fromEntries(
    TRON_FLOWS.map(flow => [flow, Object.freeze(createTronStakeSession(flow))]),
) as Record<TronFlow, TronStakeState>;

export const getInitialTronStakeSession = (flow: TronFlow): TronStakeState =>
    initialTronStakeSessions[flow];

export const initialTronStakeTxReview: TronStakeTxReviewState = {
    precomposedTx: undefined,
    precomposedForm: undefined,
    serializedTx: undefined,
    accountKey: undefined,
};

const initialState: TronStakeReducerState = {
    sessions: {},
    txReview: initialTronStakeTxReview,
};

const getNextStep = (flow: TronFlow, step: TronStakeStepId): TronStakeStepId => {
    const steps: readonly TronStakeStepId[] = TRON_FLOW_STEPS[flow];
    const index = steps.indexOf(step);

    return steps[index + 1] ?? step;
};

type SessionPayload = { accountKey: AccountKey; flow: TronFlow };
type GoToStepPayload = SessionPayload & { step: TronStakeStepId };
type PendingTransactionConfirmedPayload = SessionPayload & { txid: string };
type SubmitFinishedPayload = SessionPayload & {
    txid?: string;
    error?: TronStakeError;
    freeze?: TronStakeFreezeResult;
    submitted?: TronStakeSubmittedAmount;
};
type StorePrecomposedTransactionPayload = {
    precomposedTx: PrecomposedTransactionFinal;
    precomposedForm: FormState;
    accountKey: AccountKey;
};
type StoreSignedTransactionPayload = { serializedTx: SerializedTx };

const getSession = (
    state: TronStakeReducerState,
    accountKey: AccountKey,
    flow: TronFlow,
): TronStakeState => state.sessions[accountKey]?.[flow] ?? createTronStakeSession(flow);

const setSession = (
    state: TronStakeReducerState,
    accountKey: AccountKey,
    flow: TronFlow,
    session: TronStakeState,
) => {
    state.sessions[accountKey] = { ...state.sessions[accountKey], [flow]: session };
};

const tronStakeSlice = createSlice({
    name: TRON_STAKE_PREFIX,
    initialState,
    reducers: {
        goToStep(state: TronStakeReducerState, action: PayloadAction<GoToStepPayload>) {
            const { accountKey, flow, step } = action.payload;
            setSession(state, accountKey, flow, { ...getSession(state, accountKey, flow), step });
        },
        pendingTransactionConfirmed(
            state: TronStakeReducerState,
            action: PayloadAction<PendingTransactionConfirmedPayload>,
        ) {
            const { accountKey, flow, txid } = action.payload;
            const session = getSession(state, accountKey, flow);

            if (session.pendingTxid !== txid) {
                return;
            }

            setSession(state, accountKey, flow, {
                ...session,
                pendingTxid: null,
                step: getNextStep(flow, session.step),
            });
        },
        pendingTransactionFailed(
            state: TronStakeReducerState,
            action: PayloadAction<SessionPayload>,
        ) {
            const { accountKey, flow } = action.payload;
            const session = getSession(state, accountKey, flow);
            setSession(state, accountKey, flow, {
                ...session,
                pendingTxid: null,
                error: { kind: 'confirmation-failed' },
                freeze: session.step === 'freeze' ? null : session.freeze,
            });
        },
        reset(state: TronStakeReducerState, action: PayloadAction<SessionPayload>) {
            const { accountKey, flow } = action.payload;
            setSession(state, accountKey, flow, createTronStakeSession(flow));
        },
        submitStarted(state: TronStakeReducerState, action: PayloadAction<SessionPayload>) {
            const { accountKey, flow } = action.payload;
            setSession(state, accountKey, flow, {
                ...getSession(state, accountKey, flow),
                isSubmitting: true,
                error: null,
            });
        },
        submitFinished(state: TronStakeReducerState, action: PayloadAction<SubmitFinishedPayload>) {
            const { accountKey, flow, txid, error, freeze, submitted } = action.payload;
            const session = getSession(state, accountKey, flow);
            setSession(state, accountKey, flow, {
                ...session,
                isSubmitting: false,
                pendingTxid: txid ?? null,
                error: error && error.kind !== 'cancelled' ? error : null,
                freeze: freeze ?? session.freeze,
                submitted: submitted ?? session.submitted,
            });
        },
        storePrecomposedTransaction(
            state: TronStakeReducerState,
            action: PayloadAction<StorePrecomposedTransactionPayload>,
        ) {
            state.txReview.precomposedTx = action.payload.precomposedTx;
            state.txReview.precomposedForm = action.payload.precomposedForm;
            state.txReview.accountKey = action.payload.accountKey;
            state.txReview.serializedTx = undefined;
        },
        storeSignedTransaction(
            state: TronStakeReducerState,
            action: PayloadAction<StoreSignedTransactionPayload>,
        ) {
            state.txReview.serializedTx = action.payload.serializedTx;
        },
        discardTransaction(state: TronStakeReducerState) {
            state.txReview = { ...initialTronStakeTxReview };
        },
    },
});

export const tronStakeActions = tronStakeSlice.actions;
export const tronStakeReducer = tronStakeSlice.reducer;
