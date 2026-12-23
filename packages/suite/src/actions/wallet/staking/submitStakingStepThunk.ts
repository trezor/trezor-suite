import { type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import {
    WALLET_MISMATCH_ERROR_CODE,
    setConnectionModal,
    setConnectionMode,
    verifyDeviceSession,
} from '@suite/device';
import {
    type ModalRootState,
    closeModal,
    openDeferredModal,
    openModal,
    preserveModal,
    selectIsDeviceInteractionModalActive,
    selectIsTransactionReviewActive,
    selectModalType,
} from '@suite/modal';
import { getTransactionCreatedEventPayload } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type CancelStakingStepThunkDeps,
    type CancelStakingStepThunkState,
    type DiscardStakingSessionThunkState,
    type SignStakingStepThunkDeps,
    type SignStakingStepThunkState,
    type StakingEngineRejection,
    type StakingSession,
    type StakingSessionKey,
    type StakingSignRequest,
    type StakingSigningAttempt,
    broadcastStakingStepThunk,
    cancelStakingStepThunk,
    discardStakingSessionThunk,
    getCachedStakingProductInfo,
    getStakingCurrentStep,
    isStakingReviewStep,
    selectStakingAccountPositionEntry,
    selectStakingSession,
    signStakingStepThunk,
} from '@suite-common/earn-staking';
import {
    STAKING_SIGNING_ERROR_CODES,
    type StakingFeeLevelLabel,
} from '@suite-common/earn-staking-common';
import { type QueryClientDep } from '@suite-common/react-query';
import { type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type SyncAccountsWithBlockchainThunkDeps,
    type SyncAccountsWithBlockchainThunkState,
    formDraftActions,
    selectAccountByKey,
    syncAccountsWithBlockchainThunk,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getFormDraftKey, getTxValidityTimeoutInMs } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { toStakingTxReviewState } from '#src/components/suite/modals/ReduxModal/TransactionReviewModal/stakingTransactionReview';
import { getDeviceErrorMessage } from '#src/utils/wallet/getDeviceErrorMessage';

import { getStakingCardanoPoolDelegation } from './getStakingCardanoPoolDelegation';
import { getStakingFormModal } from './getStakingFormModal';

const actionPrefix = '@earn';

type StakingStepFlowApi = {
    dispatch: ThunkDispatch<SubmitStakingStepThunkState, SubmitStakingStepThunkDeps, UnknownAction>;
    getState: () => SubmitStakingStepThunkState;
    extra: SubmitStakingStepThunkDeps;
};

type StakingStepFlowParams = {
    signRequest: StakingSignRequest;
    feeLevel: StakingFeeLevelLabel;
    stakeFlow?: StakeModalFlow;
};

// A retry asked for while the device still holds the signing it replaces waits for that one to end.
const signingsUnderWay = new Map<StakingSessionKey, Promise<unknown>>();

const REJECTION_ERROR_CODES: Partial<Record<StakingEngineRejection, string>> = {
    'device-not-selected': 'Device_Disconnected',
    'device-disconnected': 'Device_Disconnected',
    'device-mismatch': WALLET_MISMATCH_ERROR_CODE,
    'step-expired': STAKING_SIGNING_ERROR_CODES.expired,
};

// A signing the engine refused to start because the session moved on from the request. The form
// already shows what replaced it, so there is nothing to tell the user.
const SUPERSEDED_REJECTIONS = [
    'attempt-superseded',
    'session-replaced',
    'session-not-found',
    'step-not-ready',
] as const satisfies StakingEngineRejection[];

// The toast names a code, never the message of a device or a backend, which may carry account data.
const getSigningErrorToast = (code: string) =>
    notificationsActions.addToast({
        type: 'sign-tx-error',
        error: getDeviceErrorMessage({ code, message: '' }) ?? code,
    });

const selectStepUnderWay = (state: SubmitStakingStepThunkState, sessionKey: StakingSessionKey) => {
    const session = selectStakingSession(state, sessionKey);

    if (session === null) return null;

    return { session, step: getStakingCurrentStep(session) };
};

const selectIsSignRequestCurrent = (
    state: SubmitStakingStepThunkState,
    { sessionKey, sessionId, stepId, quoteId }: StakingSignRequest,
) => {
    const current = selectStepUnderWay(state, sessionKey);

    return (
        current !== null &&
        current.session.id === sessionId &&
        current.step?.id === stepId &&
        current.step.status === 'composed' &&
        current.step.quoteId === quoteId
    );
};

const selectIsReviewOnScreen = (state: ModalRootState) =>
    selectIsDeviceInteractionModalActive(state) || selectModalType(state) === 'review-transaction';

const removeFormDraft = ({ plan }: StakingSession, account: Account) => {
    if (plan.operation !== 'stake' && plan.operation !== 'unstake') return null;

    return formDraftActions.removeDraft({ key: getFormDraftKey(plan.operation, account.key) });
};

const signReviewAndBroadcast = async (
    { signRequest, feeLevel, stakeFlow }: StakingStepFlowParams,
    { dispatch, getState, extra }: StakingStepFlowApi,
) => {
    const { sessionKey } = signRequest;
    const session = selectStakingSession(getState(), sessionKey);
    const account = session === null ? null : selectAccountByKey(getState(), session.accountKey);
    const device = selectSelectedDevice(getState());

    if (session === null || account === null) return;

    if (!selectIsSignRequestCurrent(getState(), signRequest)) return;

    if (!device?.connected || !device.available) {
        if (device?.descriptor?.apiType === 'bluetooth') {
            dispatch(setConnectionMode('bluetooth'));
        }

        dispatch(setConnectionModal(true));

        return;
    }

    const formModal = getStakingFormModal(session.plan, account, stakeFlow);
    const isCardano = account.networkType === 'cardano';

    // The device prompts replace the form modal and are kept until the review or the form follows.
    dispatch(preserveModal());

    const signing = dispatch(signStakingStepThunk({ ...signRequest, feeLevel }));

    signingsUnderWay.set(sessionKey, signing);

    const signed = await signing;

    if (signingsUnderWay.get(sessionKey) === signing) {
        signingsUnderWay.delete(sessionKey);
    }

    if (!signStakingStepThunk.fulfilled.match(signed)) {
        const rejection =
            (signStakingStepThunk.rejected.match(signed) ? signed.payload : undefined) ??
            'adapter-failed';

        const ended = selectStepUnderWay(getState(), sessionKey);

        if (ended?.session.id !== session.id) return;
        if (ended.step !== null && isStakingReviewStep(ended.step)) return;

        if (
            rejection === 'step-expired' &&
            getTxValidityTimeoutInMs(account.networkType) > 0 &&
            selectIsReviewOnScreen(getState())
        ) {
            return;
        }

        if (rejection !== 'cancelled' && !isArrayMember(rejection, SUPERSEDED_REJECTIONS)) {
            const errorCode =
                rejection === 'adapter-failed'
                    ? ended.step?.error?.code
                    : REJECTION_ERROR_CODES[rejection];

            dispatch(getSigningErrorToast(errorCode ?? rejection));
        }

        dispatch(closeModal());
        dispatch(openModal(formModal));

        return;
    }

    const { attempt } = signed.meta;

    const cardanoPoolDelegation = isCardano
        ? getStakingCardanoPoolDelegation({
              plan: session.plan,
              position:
                  selectStakingAccountPositionEntry(getState(), account.key)?.position ?? null,
              productInfo: getCachedStakingProductInfo(
                  extra.services.queryClient,
                  session.plan.productId,
              ),
          })
        : undefined;

    const finish = async () => {
        const draftRemoval = removeFormDraft(session, account);

        if (draftRemoval !== null) dispatch(draftRemoval);

        const sent = selectStepUnderWay(getState(), sessionKey);

        // A plan with a step left, as one that waits for a confirmation, keeps its session.
        if (sent !== null && sent.step === null) {
            await dispatch(discardStakingSessionThunk({ sessionKey, sessionId: sent.session.id }));
        }

        if (cardanoPoolDelegation !== undefined) {
            extra.services.analytics.report({
                type: events.stakingCardanoPoolDelegationEvent.name,
                payload: cardanoPoolDelegation,
            });
        }

        // The engine refreshed the one account; the other accounts of the network follow, and the
        // periodic sync starts over from here.
        void dispatch(syncAccountsWithBlockchainThunk({ symbol: account.symbol }));
    };

    const broadcast = async (signedAttempt: StakingSigningAttempt) => {
        const result = await dispatch(
            broadcastStakingStepThunk({ sessionKey, attempt: signedAttempt }),
        );

        return broadcastStakingStepThunk.fulfilled.match(result);
    };

    // Cardano is confirmed on the device alone and sent at once. A Solana split is reviewed on the
    // device alone too, but keeps the app's confirmation before it is sent, as it always had.
    if (isCardano) {
        const signedStep = selectStepUnderWay(getState(), sessionKey)?.step;

        if (signedStep != null && isStakingReviewStep(signedStep)) {
            const review = toStakingTxReviewState({
                review: { session, step: signedStep },
                account,
            });

            if (review !== null) {
                extra.services.analytics.report({
                    type: events.transactionCreatedEvent.name,
                    payload: getTransactionCreatedEventPayload({
                        action: 'sent',
                        account,
                        precomposedForm: review.precomposedForm,
                        tokens: '',
                        txType: 'stake',
                    }),
                });
            }
        }

        const isSent = await broadcast(attempt);

        dispatch(closeModal());

        if (isSent) {
            await finish();

            return;
        }

        // Without a review to send the signature from again, the form signs anew.
        await dispatch(discardStakingSessionThunk({ sessionKey, sessionId: session.id }));
        dispatch(openModal(formModal));

        return;
    }

    let isSignatureKept = true;

    while (isSignatureKept) {
        const reviewDecision = dispatch(
            openDeferredModal(
                { type: 'review-transaction' },
                { devicePath: device.path, cancelWith: false },
            ),
        );

        if (!(await reviewDecision)) {
            await dispatch(cancelStakingStepThunk({ sessionKey, attempt }));

            return;
        }

        const isSent = await broadcast(attempt);

        if (selectIsTransactionReviewActive(getState(), reviewDecision)) {
            dispatch(closeModal());
        }

        if (isSent) {
            await finish();

            return;
        }

        // A failed push keeps the step signed: the review opens again to send the same signature.
        const failedStep = selectStepUnderWay(getState(), sessionKey)?.step;

        isSignatureKept =
            failedStep?.status === 'signed' && failedStep.attemptId === attempt.attemptId;
    }

    dispatch(closeModal());
    dispatch(openModal(formModal));
};

export type SubmitStakingStepThunkState = SignStakingStepThunkState &
    BroadcastStakingStepThunkState &
    CancelStakingStepThunkState &
    DiscardStakingSessionThunkState &
    SyncAccountsWithBlockchainThunkState &
    ModalRootState;

export type SubmitStakingStepThunkDeps = SignStakingStepThunkDeps &
    BroadcastStakingStepThunkDeps &
    CancelStakingStepThunkDeps &
    SyncAccountsWithBlockchainThunkDeps &
    WithServices<DesktopAnalyticsDep & QueryClientDep>;

export const submitStakingStepThunk = createThunk<
    void,
    StakingStepFlowParams,
    { state: SubmitStakingStepThunkState; extra: SubmitStakingStepThunkDeps }
>(`${actionPrefix}/submitStakingStep`, async (params, { dispatch, getState, extra }) => {
    const session = selectStakingSession(getState(), params.signRequest.sessionKey);
    const account = session === null ? null : selectAccountByKey(getState(), session.accountKey);
    const device = selectSelectedDevice(getState());

    if (session === null || account === null) return;

    if (!selectIsSignRequestCurrent(getState(), params.signRequest)) return;

    if (device?.connected && device.available) {
        if (device.state?.staticSessionId !== account.deviceState) {
            dispatch(getSigningErrorToast(WALLET_MISMATCH_ERROR_CODE));

            return;
        }

        // PIN and passphrase are answered before the step starts signing, so their prompts spend
        // none of its validity.
        dispatch(preserveModal());

        const verification = await verifyDeviceSession(device);

        if (verification.status !== 'verified') {
            if (verification.status === 'failed') {
                dispatch(
                    getSigningErrorToast(verification.code ?? STAKING_SIGNING_ERROR_CODES.failed),
                );
            }

            dispatch(closeModal());
            dispatch(openModal(getStakingFormModal(session.plan, account, params.stakeFlow)));

            return;
        }
    }

    await signReviewAndBroadcast(params, { dispatch, getState, extra });
});

type RetryStakingSigningParams = {
    sessionKey: StakingSessionKey;
    feeLevel: StakingFeeLevelLabel;
};

export type RetryStakingSigningThunkState = SubmitStakingStepThunkState;

export type RetryStakingSigningThunkDeps = SubmitStakingStepThunkDeps;

export const retryStakingSigningThunk = createThunk<
    void,
    RetryStakingSigningParams,
    { state: RetryStakingSigningThunkState; extra: RetryStakingSigningThunkDeps }
>(
    `${actionPrefix}/retryStakingSigning`,
    async ({ sessionKey, feeLevel }, { dispatch, getState, extra }) => {
        await signingsUnderWay.get(sessionKey);

        const reviewed = selectStepUnderWay(getState(), sessionKey);

        if (reviewed?.step?.status === 'signed') {
            const { session, step } = reviewed;
            const attempt = { sessionId: session.id, stepId: step.id, attemptId: step.attemptId };
            const isExpired = step.expiresAt !== null && step.expiresAt <= Date.now();

            // The engine expires a signature it is asked to send past its deadline; one still
            // valid is given up by the user.
            if (isExpired) {
                await dispatch(broadcastStakingStepThunk({ sessionKey, attempt }));
            } else {
                await dispatch(cancelStakingStepThunk({ sessionKey, attempt }));
            }
        }

        const composed = selectStepUnderWay(getState(), sessionKey);

        if (composed?.step?.status !== 'composed') return;

        const signRequest = {
            sessionKey,
            sessionId: composed.session.id,
            stepId: composed.step.id,
            quoteId: composed.step.quoteId,
        };

        await signReviewAndBroadcast({ signRequest, feeLevel }, { dispatch, getState, extra });
    },
);
