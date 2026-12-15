import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type WrappedNativeTokenStackParamList,
    type WrappedNativeTokenStackRoutes,
} from '@suite-native/navigation';

import { WrappedNativeTokenCompleteContent } from '../../components/earn/WrappedNativeTokenCompleteContent';

type RouteProps = RouteProp<
    WrappedNativeTokenStackParamList,
    WrappedNativeTokenStackRoutes.UnwrapNativeTokenComplete
>;

export const UnwrapNativeTokenCompleteScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey, amount } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <WrappedNativeTokenCompleteContent
            accountKey={accountKey}
            amount={amount}
            deviceKey={selectedDeviceKey}
            flowType="unwrap"
        />
    );
};
