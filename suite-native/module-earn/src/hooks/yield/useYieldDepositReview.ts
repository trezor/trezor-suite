import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type YieldFlowResolvedData,
    type YieldRootState,
    isYieldTxReviewForFlow,
    selectYieldTxReview,
} from '@suite-common/wallet-core';
import type {
    StackNavigationProps,
    YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useYieldReviewAnalytics } from './useYieldReviewAnalytics';
import {
    pushYieldActionReviewThunk,
    signYieldActionReviewThunk,
} from '../../thunks/yield/yieldTransactionThunks';
import { useEarnTransactionReview } from '../earn/useEarnTransactionReview';

type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositReview
>;

interface UseYieldDepositReviewProps {
    flowData: YieldFlowResolvedData;
    flowKey: string;
    onReviewLeave?: () => void;
}

export const useYieldDepositReview = ({
    flowData,
    flowKey,
    onReviewLeave,
}: UseYieldDepositReviewProps) => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();

    const { reportError: reportDepositError, reportCancel: reportDepositCancel } =
        useYieldReviewAnalytics({
            flow: 'deposit',
            networkSymbol: flowData.account.symbol,
            vaultId: flowData.vault.id,
        });

    const txReview = useSelector((state: YieldRootState) => selectYieldTxReview(state));

    // A leftover signed tx from a previous review of the same account must not appear
    // as signed here, hence the flow identity and `notBefore` guard.
    const [reviewOpenedAt] = useState(() => Date.now());

    const isDepositSigned =
        isYieldTxReviewForFlow(txReview, {
            accountKey: flowData.account.key,
            flowKey,
            flowType: 'deposit',
            notBefore: reviewOpenedAt,
        }) && !!txReview.serializedTx;

    const signAction = useCallback(
        () => dispatch(signYieldActionReviewThunk({ flowData, flowKey, flowType: 'deposit' })),
        [dispatch, flowData, flowKey],
    );

    const pushAction = useCallback(
        () => dispatch(pushYieldActionReviewThunk({ flowData, flowKey, flowType: 'deposit' })),
        [dispatch, flowData, flowKey],
    );

    const onPushSuccess = useCallback(() => navigation.goBack(), [navigation]);

    const { finalizeSubmit, leaveReviewFromDeviceCancel, startReview, status, submitReview } =
        useEarnTransactionReview({
            formType: 'yield-deposit',
            networkSymbol: flowData.account.symbol,
            deviceStaticSessionId: flowData.account.deviceState,
            isSigned: isDepositSigned,
            navigation,
            onPushSuccess,
            onReviewLeave,
            reportCancel: reportDepositCancel,
            reportError: reportDepositError,
            signAction,
            pushAction,
        });

    const submitDeposit = useCallback(async () => {
        const pushedPayload = await submitReview();

        return pushedPayload?.txid;
    }, [submitReview]);

    const finalizeDepositSubmit = useCallback(
        (txid: string) => finalizeSubmit({ txid }),
        [finalizeSubmit],
    );

    return {
        finalizeDepositSubmit,
        leaveReviewFromDeviceCancel,
        startReview,
        status,
        submitDeposit,
    };
};
