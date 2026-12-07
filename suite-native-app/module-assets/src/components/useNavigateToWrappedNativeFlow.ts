import { useNavigation } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { injectNativeAnalytics } from '@suite-native/analytics';
import {
    type AssetsStackParamList,
    type AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    WrappedNativeTokenStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

type NavigationProps = StackToStackCompositeNavigationProps<
    AssetsStackParamList,
    AssetsStackRoutes.AssetDetail,
    RootStackParamList
>;

const WRAPPED_NATIVE_FLOW_ROUTES = {
    wrap: { screen: WrappedNativeTokenStackRoutes.WrapNativeToken, to: 'wrap-form' },
    unwrap: { screen: WrappedNativeTokenStackRoutes.UnwrapNativeToken, to: 'unwrap-form' },
} as const satisfies Record<
    WrappedNativeFlowType,
    { screen: WrappedNativeTokenStackRoutes; to: 'wrap-form' | 'unwrap-form' }
>;

// Takes the network instead of reading the route: the settings sheet renders outside the screen.
export const useNavigateToWrappedNativeFlow = (networkSymbol: NetworkSymbol) => {
    const navigation = useNavigation<NavigationProps>();
    const { analytics } = useServices(injectNativeAnalytics);

    return (flow: WrappedNativeFlowType, accountKey: AccountKey) => {
        const { screen, to } = WRAPPED_NATIVE_FLOW_ROUTES[flow];

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: { action: 'continue', from: 'asset-detail-menu', to, networkSymbol },
        });
        navigation.navigate(RootStackRoutes.WrappedNativeTokenNavigator, {
            screen,
            params: { accountKey },
        });
    };
};
