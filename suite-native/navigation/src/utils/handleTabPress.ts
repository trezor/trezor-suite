import { type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { StackActions } from '@react-navigation/native';

import { RootStackRoutes } from '../routes';
import { type TabsOptions } from '../types';

type HandleTabPressParams = {
    navigation: Pick<
        BottomTabBarProps['navigation'],
        'emit' | 'getParent' | 'isFocused' | 'navigate'
    >;
    routeKey: string;
    tab: Pick<TabsOptions[string], 'routeName' | 'params'>;
    isFocused: boolean;
    isSideTab: boolean;
};

export const handleTabPress = ({
    navigation,
    routeKey,
    tab: { routeName, params },
    isFocused,
    isSideTab,
}: HandleTabPressParams) => {
    const event = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
    if (event.defaultPrevented) return;

    if (isSideTab && !navigation.isFocused()) {
        navigation
            .getParent()
            ?.dispatch(StackActions.popTo(RootStackRoutes.AppTabs, { screen: routeName, params }));
    } else if (!isFocused) {
        navigation.navigate(routeName, { ...params });
    }
};
