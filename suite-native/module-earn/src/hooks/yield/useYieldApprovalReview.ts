import { useCallback, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { StackActions, useNavigation } from '@react-navigation/native';
import { isRejected } from '@reduxjs/toolkit';

import { events } from '@suite-common/analytics';
import { selectIsMevProtectionFeatureEnabled } from '@suite-common/mev';
import {
    type YieldFlowResolvedData,
    type YieldRootState,
    formDraftActions,
    handleYieldApproveSuccessTxidThunk,
    pushSendFormTransactionThunk,
    selectIsMevProtectionEnabled,
    selectSendSerializedTx,
    selectYieldSession,
    sendFormActions,
    signTransactionThunk,
    transactionsActions,
} from '@suite-common/wallet-core';
import { type AllowanceLimitType, type AllowanceTransactionType } from '@suite-common/wallet-types';
import { injectNativeAnalytics } from '@suite-native/analytics';
import type {
    RootStackParamList,
    StackToStackCompositeNavigationProps,
    YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { useYieldApprovalReviewTransaction } from './useYieldApprovalReviewTransaction';
import { useYieldReviewLifecycle } from './useYieldReviewLifecycle';
import { getYieldAllowanceFormDraftKey } from '../../thunks/yield/yieldApprovalThunks';
import { type YieldReviewActionStatus, type YieldReviewSigningResult } from '../../types';
import { reportTransactionCreated } from '../../utils/earn/earnAnalyticsUtils';
import { isUserCancelledSignError } from '../../utils/earn/utils';
import { getYieldApprovalAnalyticsType } from '../../utils/yield/yieldAnalyticsUtils';
import { useHandleEarnReviewError } from '../earn/useHandleEarnReviewError';

type UseYieldApprovalReviewParams = {
    approvalLimitType?: AllowanceLimitType;
    flowData: YieldFlowResolvedData;
    flowKey: string;
    transactionType: AllowanceTransactionType;
};

type UseYieldApprovalReviewResult = {
    finalizeApprovalSubmit: (txid: string) => Promise<void>;
    reviewTransaction: ReturnType<typeof useYieldApprovalReviewTransaction>;
    isApprovalSigned: boolean;
    isApprovalReviewReady: boolean;
    isSigningApproval: boolean;
    leaveReviewFromDeviceCancel: () => void;
    startApprovalReview: () => Promise<YieldReviewSigningResult>;
    submitApproval: () => Promise<string | undefined>;
};

type NavigationProps = StackToStackCompositeNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositApprovalReview | YieldStackRoutes.YieldDepositRevokeReview,
    RootStackParamList
>;

export const useYieldApprovalReview = ({
    approvalLimitType,
    flowData,
    flowKey,
    transactionType,
}: UseYieldApprovalReviewParams): UseYieldApprovalReviewResult => {
    const navigation = useNavigation<NavigationProps>();
    const { analytics, dispatch, getState } = useServices(
        injectNativeAnalytics,
        injectDispatch,
        injectGetState,
    );
    const handleReviewError = useHandleEarnReviewError(navigation);
    const reportApprovalReviewEvent = useCallback(
        (payload: { action: 'continue' | 'cancel' } | { errorMessage: string }) => {
            const networkSymbol = flowData.account.symbol;
            const vaultId = flowData.vault.id;

            if ('errorMessage' in payload) {
                analytics.report({
                    type: events.yieldDepositEvent.name,
                    payload: {
                        networkSymbol,
                        vaultId,
                        action: 'continue',
                        type: 'error',
                        ...payload,
                    },
                });
            } else {
                analytics.report({
                    type: events.yieldDepositEvent.name,
                    payload: {
                        networkSymbol,
                        vaultId,
                        type: transactionType === 'revoke' ? 'revoke-modal' : 'approve-modal',
                        approvalType: getYieldApprovalAnalyticsType(approvalLimitType),
                        ...payload,
                    },
                });
            }
        },
        [analytics, approvalLimitType, flowData.account.symbol, flowData.vault.id, transactionType],
    );
    const formDraftKey = useMemo(
        () => getYieldAllowanceFormDraftKey(flowKey, transactionType),
        [flowKey, transactionType],
    );
    const [actionStatus, setActionStatus] = useState<YieldReviewActionStatus>('idle');
    const [signedApproval, setSignedApproval] = useState<string>();
    const serializedTx = useSelector(selectSendSerializedTx);
    // The send store is shared. Only this review's signature can unlock Send.
    const isApprovalSigned = !!signedApproval && signedApproval === serializedTx?.tx;
    const isSigningApproval = actionStatus === 'signing';
    const isSendingApproval = actionStatus === 'sending';
    const isMevProtectionEnabled = useSelector(selectIsMevProtectionEnabled);
    const isMevProtectionFeatureEnabled = useSelector(selectIsMevProtectionFeatureEnabled);
    const session = useSelector((state: YieldRootState) =>
        selectYieldSession(state, 'deposit', flowKey),
    );
    const { approval } = session;

    const reviewTransaction = useYieldApprovalReviewTransaction({
        accountKey: flowData.account.key,
    });

    const isPreparingApproval = approval.isSubmitting || !reviewTransaction;
    const isApprovalReviewReady = !isPreparingApproval && !isApprovalSigned;

    const reportSigningCancel = useCallback(() => {
        analytics.report({
            type: events.transactionCancelEvent.name,
            payload: {
                txType: 'yield',
                networkSymbol: flowData.account.symbol,
                stage: 'signing',
            },
        });
        reportApprovalReviewEvent({ action: 'cancel' });
    }, [analytics, flowData.account.symbol, reportApprovalReviewEvent]);

    const { leaveReviewFromDeviceCancel, markReviewNavigationSuccess, requestSignature } =
        useYieldReviewLifecycle({
            approval: { flowKey, transactionType },
            reportSigningCancel,
            networkSymbol: flowData.account.symbol,
            status: actionStatus === 'idle' && isApprovalSigned ? 'signed' : actionStatus,
        });

    const startApprovalReview = useCallback(async (): Promise<YieldReviewSigningResult> => {
        if (isApprovalSigned) {
            return 'signed';
        }

        if (isSigningApproval) {
            return 'already-running';
        }

        if (!reviewTransaction) {
            return 'not-ready';
        }

        const { formState, precomposedTransaction } = reviewTransaction;

        reportApprovalReviewEvent({ action: 'continue' });
        setActionStatus('signing');

        const deviceAccessResponse = await requestSignature(() =>
            dispatch(
                signTransactionThunk({
                    formState,
                    precomposedTransaction,
                    selectedAccount: flowData.account,
                }),
            ),
        );

        setActionStatus('idle');
        if (deviceAccessResponse && !deviceAccessResponse.success) {
            reportApprovalReviewEvent({ errorMessage: 'submit-failed' });
            handleReviewError({
                error: 'sign-transaction-failed',
                message: 'Prioritized device access failed.',
            });

            return 'failed';
        }

        const signTransactionResponse = deviceAccessResponse?.payload;

        if (!signTransactionResponse) return 'cancelled';
        if (isRejected(signTransactionResponse)) {
            if (isUserCancelledSignError(signTransactionResponse.payload)) {
                reportSigningCancel();

                return 'cancelled';
            }

            reportApprovalReviewEvent({ errorMessage: 'submit-failed' });
            handleReviewError(signTransactionResponse.payload);

            return 'failed';
        }

        setSignedApproval(signTransactionResponse.payload.serializedTx);

        return 'signed';
    }, [
        reportSigningCancel,
        dispatch,
        flowData.account,
        handleReviewError,
        isApprovalSigned,
        isSigningApproval,
        reportApprovalReviewEvent,
        reviewTransaction,
        requestSignature,
    ]);

    const submitApproval = useCallback(async (): Promise<string | undefined> => {
        if (
            isSendingApproval ||
            !signedApproval ||
            signedApproval !== selectSendSerializedTx(getState())?.tx
        ) {
            return undefined;
        }

        setActionStatus('sending');

        if (reviewTransaction) {
            reportTransactionCreated({
                analytics,
                symbol: flowData.account.symbol,
                precomposedTransaction: reviewTransaction.precomposedTransaction,
                formState: reviewTransaction.formState,
                txType: 'yield',
            });
        }

        const pushResponse = await dispatch(
            pushSendFormTransactionThunk({
                selectedAccount: flowData.account,
                isMevProtectionEnabled: isMevProtectionEnabled && isMevProtectionFeatureEnabled,
            }),
        );

        dispatch(
            transactionsActions.transactionBroadcastStatus({
                account: flowData.account,
                flow: transactionType,
                ...(isRejected(pushResponse)
                    ? ({ status: 'error' } as const)
                    : ({ status: 'success', txid: pushResponse.payload.payload.txid } as const)),
            }),
        );

        if (isRejected(pushResponse)) {
            setActionStatus('idle');
            reportApprovalReviewEvent({ errorMessage: 'push-failed' });
            handleReviewError(pushResponse.payload);

            return undefined;
        }

        return pushResponse.payload.payload.txid;
    }, [
        analytics,
        dispatch,
        flowData.account,
        handleReviewError,
        getState,
        signedApproval,
        isMevProtectionEnabled,
        isMevProtectionFeatureEnabled,
        isSendingApproval,
        reportApprovalReviewEvent,
        reviewTransaction,
        transactionType,
    ]);

    // Fired when the pushed transaction appears in the transactions store; the
    // store keeps returning it afterwards, so guard against repeated finalization
    // (pop(1) dispatched twice would leave the whole flow).
    const hasFinalizedSubmitRef = useRef(false);

    const finalizeApprovalSubmit = useCallback(
        async (txid: string) => {
            if (hasFinalizedSubmitRef.current) {
                return;
            }

            hasFinalizedSubmitRef.current = true;

            await dispatch(
                handleYieldApproveSuccessTxidThunk({
                    flowType: 'deposit',
                    flowKey,
                    txid,
                    fee: reviewTransaction?.precomposedTransaction.fee,
                    submittedAt: Date.now(),
                    isAmountUnlimited:
                        transactionType === 'approve' && approvalLimitType === 'unlimited',
                }),
            );
            dispatch(formDraftActions.removeDraft({ key: formDraftKey }));
            dispatch(sendFormActions.discardTransaction());
            setActionStatus('idle');
            markReviewNavigationSuccess();
            navigation.dispatch(StackActions.pop(1));
        },
        [
            approvalLimitType,
            dispatch,
            flowKey,
            formDraftKey,
            markReviewNavigationSuccess,
            navigation,
            reviewTransaction?.precomposedTransaction.fee,
            transactionType,
        ],
    );

    return {
        finalizeApprovalSubmit,
        reviewTransaction,
        isApprovalSigned,
        isApprovalReviewReady,
        isSigningApproval,
        leaveReviewFromDeviceCancel,
        startApprovalReview,
        submitApproval,
    };
};
