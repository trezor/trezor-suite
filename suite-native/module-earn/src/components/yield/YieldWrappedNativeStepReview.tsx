import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type WrappedNativeFlowType,
    type YieldRootState,
    selectYieldSessionByFlowKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { useYieldFlowData } from '@suite-native/earn';
import {
    type StackNavigationProps,
    type YieldFlowParams,
    type YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useWrappedNativeReviewPreview } from '../../hooks/earn/useWrappedNativeReviewPreview';
import { useYieldFlowAnalytics } from '../../hooks/yield/useYieldFlowAnalytics';
import { type YieldBroadcastTransaction } from '../../types';
import { WrappedNativeTokenReviewContent } from '../earn/WrappedNativeTokenReviewContent';

const formRoutes = {
    wrap: YieldStackRoutes.YieldDepositWrap,
    unwrap: YieldStackRoutes.YieldWithdrawUnwrap,
} as const;

type YieldWrappedNativeStepReviewProps = {
    flowType: WrappedNativeFlowType;
    routeParams: YieldFlowParams;
};

type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositWrapReview | YieldStackRoutes.YieldWithdrawUnwrapReview
>;

/** Review of the wrap step of a deposit and of the unwrap step of a withdrawal. */
export const YieldWrappedNativeStepReview = ({
    flowType,
    routeParams,
}: YieldWrappedNativeStepReviewProps) => {
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);
    const yieldFlowType = flowType === 'wrap' ? 'deposit' : 'withdraw';

    const { account, flowKey, resolutionStatus, vault } = useYieldFlowData(routeParams);
    const { reportDeposit, reportWithdraw } = useYieldFlowAnalytics({
        networkSymbol: account?.symbol,
        vaultId: vault?.id,
    });
    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, yieldFlowType, flowKey),
    );
    const operation = session?.withdrawOperation ?? 'withdraw';
    const handleReviewError = useCallback(
        (errorMessage: 'submit-failed' | 'push-failed') => {
            const payload = {
                action: 'continue',
                type: 'error',
                errorMessage: `${flowType}-${errorMessage}`,
            } as const;

            if (flowType === 'wrap') {
                reportDeposit(payload);
            } else {
                reportWithdraw({ ...payload, operation });
            }
        },
        [flowType, operation, reportDeposit, reportWithdraw],
    );

    const actionReview = session?.action.review;
    const review = actionReview?.type === flowType ? actionReview : null;

    const { preview, spentToken } = useWrappedNativeReviewPreview({
        account,
        amount: review?.amount,
        flowType,
        unsignedTransaction: review?.unsignedTransaction,
    });

    useEffect(() => {
        if (resolutionStatus !== 'resolved') {
            return;
        }

        if (!review || session?.step !== flowType) {
            navigation.navigate(formRoutes[flowType], routeParams);
        }
    }, [flowType, navigation, resolutionStatus, review, routeParams, session?.step]);

    const handleBroadcast = useCallback(
        ({ txid, fee, nonce }: YieldBroadcastTransaction) => {
            if (!flowKey || !review) {
                return;
            }

            dispatch(
                yieldActions.setPendingTx({
                    flowType: yieldFlowType,
                    flowKey,
                    tx: {
                        type: flowType,
                        txid,
                        amount: review.amount,
                        fee,
                        nonce,
                        submittedAt: Date.now(),
                    },
                }),
            );
            navigation.popTo(formRoutes[flowType], routeParams);
        },
        [dispatch, flowKey, flowType, navigation, review, routeParams, yieldFlowType],
    );

    if (resolutionStatus !== 'resolved' || !account || !spentToken || !review || !preview) {
        return null;
    }

    return (
        <WrappedNativeTokenReviewContent
            account={account}
            amount={review.amount}
            flowContext="in-flow"
            flowType={flowType}
            onBroadcast={handleBroadcast}
            onError={handleReviewError}
            preview={preview}
            spentToken={spentToken}
            unsignedTransaction={review.unsignedTransaction}
        />
    );
};
