import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useYieldFlowData } from '@suite-native/earn';
import { type YieldStackParamList, YieldStackRoutes } from '@suite-native/navigation';

import { YieldDepositApprovalReviewContent } from '../../components/yield/YieldDepositApprovalReviewContent';

type ApprovalReviewRouteProps = RouteProp<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositApprovalReview
>;
type RevokeReviewRouteProps = RouteProp<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositRevokeReview
>;
type RouteProps = ApprovalReviewRouteProps | RevokeReviewRouteProps;

export const YieldDepositApprovalTransactionDataReviewScreen = () => {
    const route = useRoute<RouteProps>();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const yieldFlowData = useYieldFlowData(route.params);
    const { flowData, flowKey, resolutionStatus, vaultName } = yieldFlowData;

    const isRevokeReview = route.name === YieldStackRoutes.YieldDepositRevokeReview;
    const transactionType = isRevokeReview ? 'revoke' : 'approve';
    const approvalLimitType = isRevokeReview ? undefined : route.params.approvalLimitType;

    if (resolutionStatus !== 'resolved' || !device) {
        return null;
    }

    return (
        <YieldDepositApprovalReviewContent
            approvalLimitType={approvalLimitType}
            device={device}
            flowData={flowData}
            flowKey={flowKey}
            transactionType={transactionType}
            vaultName={vaultName}
        />
    );
};
