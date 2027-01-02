import { type RouteProp, useRoute } from '@react-navigation/native';

import { type YieldStackParamList, type YieldStackRoutes } from '@suite-native/navigation';

import { YieldWrappedNativeStepReview } from '../../components/yield/YieldWrappedNativeStepReview';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldDepositWrapReview>;

export const YieldDepositWrapReviewScreen = () => {
    const route = useRoute<RouteProps>();

    return <YieldWrappedNativeStepReview flowType="wrap" routeParams={route.params} />;
};
