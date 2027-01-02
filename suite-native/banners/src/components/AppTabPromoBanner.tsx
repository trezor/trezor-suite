import { useNavigation } from '@react-navigation/native';
import { type UnknownAction } from '@reduxjs/toolkit';

import { events as commonAnalyticsEvents } from '@suite-common/analytics';
import { injectNativeAnalytics } from '@suite-native/analytics';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type TabNavigationProp,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { Banner, type BannerProps } from './Banner';

type NavigationProps = TabNavigationProp<AppTabsParamList, AppTabsRoutes>;

type AppTabTarget = {
    [Route in keyof AppTabsParamList]: [route: Route, params: AppTabsParamList[Route]];
}[keyof AppTabsParamList];

type AppTabPromoBannerProps = Pick<BannerProps, 'title' | 'ctaText' | 'imageSource' | 'testID'> & {
    bannerType: 'defi-yield' | 'eth-vault' | 'trading-experience';
    target: AppTabTarget;
    closeAction: UnknownAction;
};

/** Dashboard banner whose button opens one of the app's tabs. */
export const AppTabPromoBanner = ({
    bannerType,
    target,
    closeAction,
    ...bannerProps
}: AppTabPromoBannerProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const navigation = useNavigation<NavigationProps>();

    const handlePress = () => {
        analytics.report({
            type: commonAnalyticsEvents.promoDashboardBannerEvent.name,
            payload: { action: 'cta', bannerType },
        });
        navigation.navigate(...target);
    };

    const handleClose = () => {
        analytics.report({
            type: commonAnalyticsEvents.promoDashboardBannerEvent.name,
            payload: { action: 'close', bannerType },
        });
        dispatch(closeAction);
    };

    return <Banner {...bannerProps} onPress={handlePress} onClose={handleClose} />;
};
