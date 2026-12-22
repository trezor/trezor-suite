import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { StackActions } from '@react-navigation/native';

import { Box } from '@suite-native/atoms';
import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AppTabsRoutes, RootStackRoutes } from '../routes';
import { type TabsOptions } from '../types';
import {
    SideNavigationButton,
    SideTabBarPortal,
    sideBarStyle,
    useSideNavigation,
} from './SideNavigation';
import { TabBarItem } from './TabBarItem';

interface TabBarProps extends BottomTabBarProps {
    tabItemOptions: TabsOptions;
}

const tabBarStyle = prepareNativeStyle<{
    insetLeft: number;
    insetRight: number;
    insetsBottom: number;
}>((utils, { insetLeft, insetRight, insetsBottom }) => ({
    width: '100%',
    backgroundColor: utils.colors.surfaceFillPage,
    borderTopColor: utils.colors.borderNeutral,
    borderTopWidth: utils.borders.widths.small,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingLeft: Math.max(insetLeft, 20),
    paddingRight: Math.max(insetRight, 20),
    paddingBottom: insetsBottom,
}));

const TabBarLabelTxKeys = {
    [AppTabsRoutes.HomeStack]: 'navigation.tabs.home',
    [AppTabsRoutes.AccountsStack]: 'navigation.tabs.accountsList',
    [AppTabsRoutes.Trading]: 'navigation.tabs.trade',
    [AppTabsRoutes.EarnStack]: 'navigation.tabs.earn',
    [AppTabsRoutes.Settings]: 'navigation.tabs.settings',
} as const satisfies Record<AppTabsRoutes, TxKeyPath>;

export const TabBar = ({ state, navigation, tabItemOptions }: TabBarProps) => {
    const { translate } = useTranslate();
    const { applyStyle } = useNativeStyles();
    const insets = useSafeAreaInsets();
    const edge = useSideNavigation();

    const bar = (
        <Box
            style={
                edge
                    ? applyStyle(sideBarStyle)
                    : applyStyle(tabBarStyle, {
                          insetLeft: insets.left,
                          insetRight: insets.right,
                          insetsBottom: insets.bottom,
                      })
            }
        >
            {state.routes.map((route, index) => {
                const isFocused = state.index === index;
                const tabOption = tabItemOptions[route.name];
                if (!tabOption) return null;
                const { routeName, iconName, focusedIconName, params } = tabOption;
                const tabBarLabelTxKey = TabBarLabelTxKeys[routeName];

                const handleTabBarItemPress = () => {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (event.defaultPrevented) return;

                    if (edge && !navigation.isFocused()) {
                        navigation.getParent()?.dispatch(
                            StackActions.popTo(RootStackRoutes.AppTabs, {
                                screen: routeName,
                                params,
                            }),
                        );
                    } else if (!isFocused) {
                        navigation.navigate(routeName, { ...params });
                    }
                };

                if (edge) {
                    return (
                        <SideNavigationButton
                            key={route.key}
                            isSelected={isFocused}
                            iconName={isFocused ? focusedIconName : iconName}
                            title={translate(tabBarLabelTxKey)}
                            onPress={handleTabBarItemPress}
                            testID={`@tabBar/${route.name}`}
                        />
                    );
                }

                return (
                    <TabBarItem
                        key={route.key}
                        isFocused={isFocused}
                        iconName={iconName}
                        focusedIconName={focusedIconName}
                        title={translate(tabBarLabelTxKey)}
                        onPress={handleTabBarItemPress}
                        testID={route.name}
                    />
                );
            })}
        </Box>
    );

    return edge ? <SideTabBarPortal>{bar}</SideTabBarPortal> : bar;
};
