import { useContext, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    BottomTabBarHeightCallbackContext,
    type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { StackActions } from '@react-navigation/native';

import {
    Box,
    GlassBackground,
    ScreenBottomEdgeFade,
    isLiquidGlassAvailable,
} from '@suite-native/atoms';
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
import { TabBarSelectionIndicator } from './TabBarSelectionIndicator';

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

const tabBarContainerStyle = prepareNativeStyle<{
    insetLeft: number;
    insetRight: number;
    insetBottom: number;
}>(({ spacings }, { insetLeft, insetRight, insetBottom }) => ({
    position: 'absolute',
    left: 0,
    paddingLeft: Math.max(insetLeft, spacings.sp20),
    right: 0,
    paddingRight: Math.max(insetRight, spacings.sp20),
    bottom: 0,
    paddingBottom: Math.max(insetBottom - spacings.sp12, spacings.sp12),
}));

const tabBarPillStyle = prepareNativeStyle(({ spacings }) => ({
    padding: spacings.sp4,
}));

const tabRowStyle = prepareNativeStyle(() => ({
    flexDirection: 'row',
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

    const reportTabBarHeight = useContext(BottomTabBarHeightCallbackContext);
    const [rowWidth, setRowWidth] = useState(0);
    const visibleRoutes = state.routes.filter(route => tabItemOptions[route.name]);
    const focusedKey = state.routes[state.index]?.key;
    const items = visibleRoutes.map(route => {
        const isFocused = route.key === focusedKey;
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
    });

    if (edge) {
        return (
            <SideTabBarPortal>
                <Box style={applyStyle(sideBarStyle)}>
                    <GlassBackground shape="capsule" />
                    {items}
                </Box>
            </SideTabBarPortal>
        );
    }

    if (!isLiquidGlassAvailable) {
        return (
            <Box
                style={applyStyle(tabBarStyle, {
                    insetLeft: insets.left,
                    insetRight: insets.right,
                    insetsBottom: insets.bottom,
                })}
            >
                {items}
            </Box>
        );
    }

    const selectedIndex = visibleRoutes.findIndex(route => route.key === focusedKey);

    return (
        <View
            pointerEvents="box-none"
            onLayout={event => reportTabBarHeight?.(event.nativeEvent.layout.height)}
            testID="@tabBar"
            style={applyStyle(tabBarContainerStyle, {
                insetLeft: insets.left,
                insetRight: insets.right,
                insetBottom: insets.bottom,
            })}
        >
            <ScreenBottomEdgeFade />
            <View style={applyStyle(tabBarPillStyle)}>
                <GlassBackground shape="capsule" />
                <View
                    style={applyStyle(tabRowStyle)}
                    onLayout={event => setRowWidth(event.nativeEvent.layout.width)}
                >
                    {rowWidth > 0 && selectedIndex >= 0 && (
                        <TabBarSelectionIndicator
                            itemWidth={rowWidth / visibleRoutes.length}
                            selectedIndex={selectedIndex}
                        />
                    )}
                    {items}
                </View>
            </View>
        </View>
    );
};
