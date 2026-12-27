import { useCallback, useEffect, useRef } from 'react';

import { useNavigation } from '@react-navigation/native';
import { isFulfilled } from '@reduxjs/toolkit';

import {
    handleYieldApproveCancelThunk,
    sendFormActions,
    yieldActions,
} from '@suite-common/wallet-core';
import { type AllowanceTransactionType } from '@suite-common/wallet-types';
import { useAlert } from '@suite-native/alerts';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { useDisableIOSGesture } from '@suite-native/navigation';
import { useConfirmReviewCancellation } from '@suite-native/transaction-management';
import TrezorConnect, { DEVICE } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { useCurrentRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { type YieldReviewStatus } from '../../types';
import { useEarnReviewCancellationAnalytics } from '../earn/useEarnReviewCancellationAnalytics';

type UseYieldReviewLifecycleParams = {
    networkSymbol: string;
    status: YieldReviewStatus;
    reportSigningCancel?: () => void;
    approval?: { flowKey: string; transactionType: AllowanceTransactionType };
};

export const useYieldReviewLifecycle = ({
    networkSymbol,
    status,
    approval,
    reportSigningCancel,
}: UseYieldReviewLifecycleParams) => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation();
    const showCancellationAlert = useConfirmReviewCancellation();
    const { hideAlert } = useAlert();
    const reportCancellation = useEarnReviewCancellationAnalytics({
        networkSymbol,
        txType: 'yield',
    });
    const hasLeft = useRef(false);
    const hasDeviceAccess = useRef(false);
    const shouldCancelLateDeviceRequest = useRef(false);
    const reviewRef = useCurrentRef({ status, approval, reportSigningCancel });

    // Native swipes send POP, which is also used for programmatic exits.
    useDisableIOSGesture();

    const requestSignature = useCallback(
        async <T>(sign: () => Promise<T>) => {
            const cancelLateDeviceRequest = () => {
                if (shouldCancelLateDeviceRequest.current) {
                    TrezorConnect.cancel({ reason: 'tx-cancelled' });
                }
            };

            const response = await requestPrioritizedDeviceAccess(async () => {
                if (hasLeft.current) return;

                hasDeviceAccess.current = true;
                TrezorConnect.on(DEVICE.BUTTON, cancelLateDeviceRequest);

                try {
                    return await sign();
                } finally {
                    TrezorConnect.off(DEVICE.BUTTON, cancelLateDeviceRequest);
                    hasDeviceAccess.current = false;
                    shouldCancelLateDeviceRequest.current = false;
                }
            });

            if (!hasLeft.current) return response;

            if (reviewRef.current.approval && response.success && isFulfilled(response.payload)) {
                dispatch(sendFormActions.clearSignedTransactionData());
            }

            return undefined;
        },
        [dispatch, reviewRef],
    );

    const endReview = useCallback(
        (reason: 'leave' | 'unmount', actionType?: string) => {
            if (hasLeft.current) return;

            hasLeft.current = true;
            const review = reviewRef.current;

            if (review.status === 'sending') return;

            if (review.status === 'signed') reportCancellation(actionType);

            if (review.status === 'signing' && actionType === 'GO_BACK') {
                review.reportSigningCancel?.();
            }

            if (hasDeviceAccess.current) {
                TrezorConnect.cancel({ reason: 'tx-cancelled' });
                // Signing that calls the backend first reaches the device only later.
                shouldCancelLateDeviceRequest.current = reason === 'leave';
            }

            if (!review.approval) {
                dispatch(yieldActions.discardTransaction());

                return;
            }

            // The connection guard can replace the content without removing the route.
            // Reconnection needs the prepared form, but must request a fresh signature.
            if (reason === 'unmount') {
                dispatch(sendFormActions.clearSignedTransactionData());

                return;
            }

            dispatch(sendFormActions.discardTransaction());
            if (review.approval.transactionType === 'approve') {
                dispatch(
                    handleYieldApproveCancelThunk({
                        flowType: 'deposit',
                        flowKey: review.approval.flowKey,
                    }),
                );
            }
        },
        [reviewRef, dispatch, reportCancellation],
    );

    const unmountRef = useCurrentRef(() => {
        endReview('unmount');
        hideAlert('reviewCancellation');
    });

    useEffect(() => {
        hasLeft.current = false;
    }, []);

    useEffect(() => () => unmountRef.current(), [unmountRef]);

    const markReviewNavigationSuccess = useCallback(() => {
        hasLeft.current = true;
    }, []);

    const leaveReviewFromDeviceCancel = useCallback(() => {
        if (hasLeft.current) return;

        endReview('leave');
        navigation.goBack();
    }, [endReview, navigation]);

    useEffect(
        () =>
            navigation.addListener('beforeRemove', event => {
                if (hasLeft.current) return;

                const { action } = event.data;

                if (action.type !== 'GO_BACK' || reviewRef.current.status === 'idle') {
                    endReview('leave', action.type);

                    return;
                }

                event.preventDefault();

                // A broadcast cannot be cancelled. Its result owns navigation.
                if (reviewRef.current.status === 'sending') return;

                showCancellationAlert().then(({ wasReviewCanceled }) => {
                    if (
                        !wasReviewCanceled ||
                        hasLeft.current ||
                        reviewRef.current.status === 'sending'
                    ) {
                        return;
                    }

                    endReview('leave', action.type);
                    navigation.dispatch(action);
                });
            }),
        [reviewRef, endReview, navigation, showCancellationAlert],
    );

    return { leaveReviewFromDeviceCancel, markReviewNavigationSuccess, requestSignature };
};
