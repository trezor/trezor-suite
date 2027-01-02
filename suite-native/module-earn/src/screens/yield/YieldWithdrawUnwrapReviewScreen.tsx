import { type RouteProp, useRoute } from '@react-navigation/native';

import { type YieldStackParamList, type YieldStackRoutes } from '@suite-native/navigation';

import { YieldWrappedNativeStepReview } from '../../components/yield/YieldWrappedNativeStepReview';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldWithdrawUnwrapReview>;

export const YieldWithdrawUnwrapReviewScreen = () => {
    const route = useRoute<RouteProps>();

    return <YieldWrappedNativeStepReview flowType="unwrap" routeParams={route.params} />;
};
