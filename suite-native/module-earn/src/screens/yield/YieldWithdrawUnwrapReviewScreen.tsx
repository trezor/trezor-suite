import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type YieldRootState,
    selectYieldSessionByFlowKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { useYieldFlowData } from '@suite-native/earn';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { WrappedNativeTokenReviewContent } from '../../components/earn/WrappedNativeTokenReviewContent';
import { useWrappedNativeReviewPreview } from '../../hooks/earn/useWrappedNativeReviewPreview';
import { useYieldFlowAnalytics } from '../../hooks/yield/useYieldFlowAnalytics';
import { type YieldBroadcastTransaction } from '../../types';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldWithdrawUnwrapReview>;
type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldWithdrawUnwrapReview
>;

export const YieldWithdrawUnwrapReviewScreen = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const yieldFlowData = useYieldFlowData(route.params);
    const { account, flowKey, resolutionStatus, vault } = yieldFlowData;
    const { reportWithdraw } = useYieldFlowAnalytics({
        networkSymbol: account?.symbol,
        vaultId: vault?.id,
    });
    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, 'withdraw', flowKey),
    );
    const operation = session?.withdrawOperation ?? 'withdraw';
    const handleReviewError = useCallback(
        (errorMessage: 'submit-failed' | 'push-failed') =>
            reportWithdraw({
                action: 'continue',
                type: 'error',
                operation,
                errorMessage: `unwrap-${errorMessage}`,
            }),
        [operation, reportWithdraw],
    );

    const actionReview = session?.action.review;
    const review = actionReview?.type === 'unwrap' ? actionReview : null;

    const { preview, spentToken } = useWrappedNativeReviewPreview({
        account,
        amount: review?.amount,
        deviceKey: selectedDeviceKey,
        flowType: 'unwrap',
        unsignedTransaction: review?.unsignedTransaction,
    });

    useEffect(() => {
        if (resolutionStatus !== 'resolved') {
            return;
        }

        if (!review || session?.step !== 'unwrap') {
            navigation.navigate(YieldStackRoutes.YieldWithdrawUnwrap, route.params);
        }
    }, [navigation, resolutionStatus, review, route.params, session?.step]);

    const handleBroadcast = useCallback(
        ({ txid, fee, nonce }: YieldBroadcastTransaction) => {
            if (!flowKey || !review) {
                return;
            }

            dispatch(
                yieldActions.setPendingTx({
                    flowType: 'withdraw',
                    flowKey,
                    tx: {
                        type: 'unwrap',
                        txid,
                        amount: review.amount,
                        fee,
                        nonce,
                        submittedAt: Date.now(),
                    },
                }),
            );
            navigation.popTo(YieldStackRoutes.YieldWithdrawUnwrap, route.params);
        },
        [dispatch, flowKey, navigation, review, route.params],
    );

    if (resolutionStatus !== 'resolved' || !account || !spentToken || !review || !preview) {
        return null;
    }

    return (
        <WrappedNativeTokenReviewContent
            account={account}
            amount={review.amount}
            flowContext="in-flow"
            flowType="unwrap"
            onBroadcast={handleBroadcast}
            onError={handleReviewError}
            preview={preview}
            spentToken={spentToken}
            unsignedTransaction={review.unsignedTransaction}
        />
    );
};
