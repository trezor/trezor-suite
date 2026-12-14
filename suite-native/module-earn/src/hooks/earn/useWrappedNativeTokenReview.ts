import { useCallback, useState } from 'react';

import { useNavigation } from '@react-navigation/native';

import { type WrappedNativeFlowType, type YieldFlowDisplayToken } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    type StackNavigationProps,
    type WrappedNativeTokenStackParamList,
    type WrappedNativeTokenStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useEarnTransactionReview } from './useEarnTransactionReview';
import { useWrappedNativeFlowAnalytics } from './useWrappedNativeFlowAnalytics';
import {
    type SignedWrappedNativeTokenTransaction,
    pushWrappedNativeTokenThunk,
    signWrappedNativeTokenThunk,
} from '../../thunks/earn/wrappedNativeTokenThunks';
import {
    type YieldBroadcastTransaction,
    type YieldReviewSigningResult,
    type YieldReviewStatus,
} from '../../types';
import { wrappedNativeTokenFlowRoutes } from '../../utils/earn/wrappedNativeTokenFlowRoutes';

type UseWrappedNativeTokenReviewParams = {
    account: Account;
    flowContext: 'standalone' | 'in-flow';
    flowType: WrappedNativeFlowType;
    token: YieldFlowDisplayToken;
    amount: string;
    unsignedTransaction: string;

    onBroadcast?: (broadcast: YieldBroadcastTransaction) => void;
    onReviewLeave?: () => void;
    onError?: (errorMessage: 'submit-failed' | 'push-failed') => void;
};

type UseWrappedNativeTokenReviewResult = {
    finalizeWrappedNativeTokenSubmit: (txid: string) => void;
    leaveReviewFromDeviceCancel: () => void;
    startReview: () => Promise<YieldReviewSigningResult>;
    status: YieldReviewStatus;
    submitWrappedNativeToken: () => Promise<string | undefined>;
};

type NavigationProps = StackNavigationProps<
    WrappedNativeTokenStackParamList,
    | WrappedNativeTokenStackRoutes.WrapNativeTokenReview
    | WrappedNativeTokenStackRoutes.UnwrapNativeTokenReview
>;

export const useWrappedNativeTokenReview = ({
    account,
    flowContext,
    flowType,
    token,
    amount,
    unsignedTransaction,
    onBroadcast,
    onReviewLeave,
    onError,
}: UseWrappedNativeTokenReviewParams): UseWrappedNativeTokenReviewResult => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();
    const [signedTransaction, setSignedTransaction] =
        useState<SignedWrappedNativeTokenTransaction | null>(null);

    // The in-flow wrap step is already tracked as yield/deposit type:'wrap', so reporting
    // yield/wrap|yield/unwrap here too would double-count it.
    const isStandaloneFlow = flowContext === 'standalone';
    const { reportError, reportSent } = useWrappedNativeFlowAnalytics({
        flowType,
        networkSymbol: account.symbol,
    });
    const handleReviewError = useCallback(
        (errorMessage: 'submit-failed' | 'push-failed') => {
            if (isStandaloneFlow) {
                reportError(errorMessage);

                return;
            }

            onError?.(errorMessage);
        },
        [isStandaloneFlow, onError, reportError],
    );

    const signAction = useCallback(
        () =>
            dispatch(signWrappedNativeTokenThunk({ account, token, amount, unsignedTransaction })),
        [account, amount, dispatch, token, unsignedTransaction],
    );
    const pushAction = useCallback(
        () =>
            signedTransaction
                ? dispatch(pushWrappedNativeTokenThunk({ account, flowType, signedTransaction }))
                : null,
        [account, dispatch, flowType, signedTransaction],
    );
    const onPushSuccess = useCallback(
        ({ txid }: { txid: string }) => {
            if (!signedTransaction) {
                return;
            }

            if (onBroadcast) {
                onBroadcast({
                    txid,
                    fee: signedTransaction.precomposedTransaction.fee,
                    nonce: signedTransaction.nonce,
                });

                return;
            }

            reportSent();
            navigation.popTo(wrappedNativeTokenFlowRoutes[flowType].form, {
                accountKey: account.key,
                pendingTransaction: {
                    amount,
                    fee: signedTransaction.precomposedTransaction.fee,
                    nonce: signedTransaction.nonce,
                    submittedAt: Date.now(),
                    txid,
                },
            });
        },
        [account, amount, flowType, navigation, onBroadcast, reportSent, signedTransaction],
    );

    const { finalizeSubmit, leaveReviewFromDeviceCancel, startReview, status, submitReview } =
        useEarnTransactionReview({
            formType: flowType === 'wrap' ? 'wrap-native' : 'unwrap-native',
            networkSymbol: account.symbol,
            deviceStaticSessionId: account.deviceState,
            isSigned: !!signedTransaction,
            navigation,
            onPushSuccess,
            onReviewLeave,
            onSignSuccess: setSignedTransaction,
            reportError: handleReviewError,
            signAction,
            pushAction,
        });

    const submitWrappedNativeToken = useCallback(async () => {
        const pushedPayload = await submitReview();

        return pushedPayload?.txid;
    }, [submitReview]);

    const finalizeWrappedNativeTokenSubmit = useCallback(
        (txid: string) => finalizeSubmit({ txid }),
        [finalizeSubmit],
    );

    return {
        finalizeWrappedNativeTokenSubmit,
        leaveReviewFromDeviceCancel,
        startReview,
        status,
        submitWrappedNativeToken,
    };
};
