import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type WrappedNativeTokenStackParamList,
    type WrappedNativeTokenStackRoutes,
} from '@suite-native/navigation';

import { StandaloneWrappedNativeReview } from '../../components/earn/StandaloneWrappedNativeReview';

type RouteProps = RouteProp<
    WrappedNativeTokenStackParamList,
    WrappedNativeTokenStackRoutes.UnwrapNativeTokenReview
>;

export const UnwrapNativeTokenReviewScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey, amount, unsignedTransaction } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <StandaloneWrappedNativeReview
            accountKey={accountKey}
            amount={amount}
            deviceKey={selectedDeviceKey}
            flowType="unwrap"
            unsignedTransaction={unsignedTransaction}
        />
    );
};
