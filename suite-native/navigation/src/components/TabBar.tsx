import { useContext, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    BottomTabBarHeightCallbackContext,
    type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';

import {
    Box,
    GlassBackground,
    ScreenBottomEdgeFade,
    hasFloatingLayout,
    isLiquidGlassAvailable,
    useIsLargeTextScale,
} from '@suite-native/atoms';
import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AppTabsRoutes } from '../routes';
import { type TabsOptions } from '../types';
import { SideTabBarPortal } from './SideBar/SideTabBarPortal';
import { useSideBarEdge } from './SideBar/sideBarContexts';
import { TabBarItem } from './TabBarItem';
import { TabBarSelectionIndicator, type TabLayout } from './TabBarSelectionIndicator';
import { handleTabPress } from '../utils/handleTabPress';
import { SIDE_TAB_GAP } from '../utils/sideBarLayout';

interface TabBarProps extends BottomTabBarProps {
    tabItemOptions: TabsOptions;
}

const sideTabBarStyle = prepareNativeStyle(utils => ({
    position: 'absolute',
    bottom: 0,
    padding: SIDE_TAB_GAP,
    gap: SIDE_TAB_GAP,
    borderRadius: utils.borders.radii.round,
    extend: {
        condition: !isLiquidGlassAvailable,
        style: {
            backgroundColor: utils.colors.elementFillElevated,
            ...utils.boxShadows.medium,
        },
    },
}));

const tabBarStyle = prepareNativeStyle<{
    insetLeft: number;
    insetRight: number;
    insetsBottom: number;
    horizontalPadding: number;
}>((utils, { insetLeft, insetRight, insetsBottom, horizontalPadding }) => ({
    width: '100%',
    backgroundColor: utils.colors.surfaceFillPage,
    borderTopColor: utils.colors.borderNeutral,
    borderTopWidth: utils.borders.widths.small,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingLeft: Math.max(insetLeft, horizontalPadding),
    paddingRight: Math.max(insetRight, horizontalPadding),
    paddingBottom: insetsBottom,
}));

const tabBarContainerStyle = prepareNativeStyle<{
    insetLeft: number;
    insetRight: number;
    insetBottom: number;
    horizontalPadding: number;
}>(({ spacings }, { insetLeft, insetRight, insetBottom, horizontalPadding }) => ({
    position: 'absolute',
    left: 0,
    paddingLeft: Math.max(insetLeft, horizontalPadding),
    right: 0,
    paddingRight: Math.max(insetRight, horizontalPadding),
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
    const edge = useSideBarEdge();
    const isLargeTextScale = useIsLargeTextScale();

    const reportTabBarHeight = useContext(BottomTabBarHeightCallbackContext);
    const [tabLayouts, setTabLayouts] = useState<Record<string, TabLayout | undefined>>({});
    const isFloating = hasFloatingLayout && !edge;
    const horizontalPadding = isLargeTextScale ? 8 : 20;
    const items = state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const tabOption = tabItemOptions[route.name];
        if (!tabOption) return null;
        const { routeName, iconName, focusedIconName } = tabOption;
        const tabBarLabelTxKey = TabBarLabelTxKeys[routeName];

        const handleTabBarItemPress = () =>
            handleTabPress({
                navigation,
                routeKey: route.key,
                tab: tabOption,
                isFocused,
                isSideTab: !!edge,
            });

        const handleTabBarItemLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
            const { x, width } = layout;
            setTabLayouts(layouts => {
                const current = layouts[route.key];

                return current?.x === x && current.width === width
                    ? layouts
                    : { ...layouts, [route.key]: { x, width } };
            });
        };

        return (
            <TabBarItem
                key={route.key}
                isFocused={isFocused}
                isSideTab={!!edge}
                isFloating={isFloating}
                iconName={iconName}
                focusedIconName={focusedIconName}
                title={translate(tabBarLabelTxKey)}
                onPress={handleTabBarItemPress}
                onLayout={isFloating ? handleTabBarItemLayout : undefined}
                testID={route.name}
            />
        );
    });

    if (edge) {
        return (
            <SideTabBarPortal>
                <Box style={applyStyle(sideTabBarStyle)}>
                    <GlassBackground />
                    {items}
                </Box>
            </SideTabBarPortal>
        );
    }

    if (!isFloating) {
        return (
            <Box
                style={applyStyle(tabBarStyle, {
                    insetLeft: insets.left,
                    insetRight: insets.right,
                    insetsBottom: insets.bottom,
                    horizontalPadding,
                })}
            >
                {items}
            </Box>
        );
    }

    const focusedRoute = state.routes[state.index];
    const selectedTabLayout = focusedRoute ? tabLayouts[focusedRoute.key] : undefined;

    return (
        <View
            pointerEvents="box-none"
            onLayout={event => reportTabBarHeight?.(event.nativeEvent.layout.height)}
            testID="@tabBar/floating"
            style={applyStyle(tabBarContainerStyle, {
                insetLeft: insets.left,
                insetRight: insets.right,
                insetBottom: insets.bottom,
                horizontalPadding,
            })}
        >
            <ScreenBottomEdgeFade />
            <View style={applyStyle(tabBarPillStyle)}>
                <GlassBackground />
                <View style={applyStyle(tabRowStyle)}>
                    {selectedTabLayout && <TabBarSelectionIndicator {...selectedTabLayout} />}
                    {items}
                </View>
            </View>
        </View>
    );
};
