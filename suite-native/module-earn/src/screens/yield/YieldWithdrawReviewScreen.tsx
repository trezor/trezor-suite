import { useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    type YieldActionReviewState,
    type YieldRootState,
    type YieldWithdrawOperation,
    getYieldWithdrawInputToken,
    selectYieldSessionByFlowKey,
} from '@suite-common/wallet-core';
import { useYieldFlowData } from '@suite-native/earn';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';

import { YieldWithdrawReviewContent } from '../../components/yield/YieldWithdrawReviewContent';
import { buildYieldReviewPreview } from '../../utils/yield/yieldReviewOutputUtils';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldWithdrawReview>;
type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldWithdrawReview
>;
type YieldWithdrawScreenReview = YieldActionReviewState & {
    type: YieldWithdrawOperation;
};

const isYieldWithdrawScreenReview = (
    actionReview: YieldActionReviewState | null | undefined,
): actionReview is YieldWithdrawScreenReview =>
    actionReview?.type === 'withdraw' || actionReview?.type === 'redeem';

export const YieldWithdrawReviewScreen = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();

    const yieldFlowData = useYieldFlowData(route.params);
    const { flowData, flowKey, resolutionStatus, vaultName } = yieldFlowData;

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, 'withdraw', flowKey),
    );

    const actionReview = session?.action.review;
    const review = isYieldWithdrawScreenReview(actionReview) ? actionReview : null;
    const reviewToken = useMemo(() => {
        if (!flowData || !review) {
            return null;
        }

        return getYieldWithdrawInputToken({ flowData, operation: review.type });
    }, [flowData, review]);
    const preview = useMemo(() => {
        if (!review || !device || !flowData || !reviewToken || vaultName === null) {
            return null;
        }

        return buildYieldReviewPreview({
            device,
            flowData,
            review,
            reviewToken,
            type: 'withdraw',
            vaultName,
        });
    }, [device, flowData, review, reviewToken, vaultName]);

    useEffect(() => {
        if (resolutionStatus !== 'resolved') {
            return;
        }

        if (session?.step === 'complete') {
            navigation.replace(YieldStackRoutes.YieldWithdrawComplete, route.params);

            return;
        }

        if (!review || session?.step !== 'action') {
            navigation.navigate(YieldStackRoutes.YieldWithdraw, route.params);
        }
    }, [navigation, resolutionStatus, review, route.params, session?.step]);

    if (resolutionStatus !== 'resolved' || !flowData || !review || !reviewToken || !preview) {
        return null;
    }

    return (
        <YieldWithdrawReviewContent
            flowData={flowData}
            flowKey={flowKey}
            operation={review.type}
            preview={preview}
            reviewToken={reviewToken}
        />
    );
};
