import { useContext, useState } from 'react';
import { View } from 'react-native';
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
} from '@suite-native/atoms';
import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AppTabsRoutes } from '../routes';
import { type TabsOptions } from '../types';
import { SideTabBarPortal } from './SideBar/SideTabBarPortal';
import { SideTabButton } from './SideBar/SideTabButton';
import { useSideBarEdge } from './SideBar/sideBarContexts';
import { TabBarItem } from './TabBarItem';
import { TabBarSelectionIndicator } from './TabBarSelectionIndicator';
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
    const edge = useSideBarEdge();

    const reportTabBarHeight = useContext(BottomTabBarHeightCallbackContext);
    const [rowWidth, setRowWidth] = useState(0);
    const isFloating = hasFloatingLayout && !edge;
    const focusedKey = state.routes[state.index]?.key;
    const tabs = state.routes.flatMap(route => {
        const tabOption = tabItemOptions[route.name];

        return tabOption ? [{ route, tabOption }] : [];
    });
    const items = tabs.map(({ route, tabOption }) => {
        const isFocused = route.key === focusedKey;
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

        if (edge) {
            return (
                <SideTabButton
                    key={route.key}
                    isSelected={isFocused}
                    iconName={isFocused ? focusedIconName : iconName}
                    accessibilityLabel={translate(tabBarLabelTxKey)}
                    onPress={handleTabBarItemPress}
                    testID={`@tabBar/${route.name}`}
                />
            );
        }

        return (
            <TabBarItem
                key={route.key}
                isFocused={isFocused}
                isFloating={isFloating}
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
                })}
            >
                {items}
            </Box>
        );
    }

    const selectedIndex = tabs.findIndex(({ route }) => route.key === focusedKey);

    return (
        <View
            pointerEvents="box-none"
            onLayout={event => reportTabBarHeight?.(event.nativeEvent.layout.height)}
            testID="@tabBar/floating"
            style={applyStyle(tabBarContainerStyle, {
                insetLeft: insets.left,
                insetRight: insets.right,
                insetBottom: insets.bottom,
            })}
        >
            <ScreenBottomEdgeFade />
            <View style={applyStyle(tabBarPillStyle)}>
                <GlassBackground />
                <View
                    style={applyStyle(tabRowStyle)}
                    onLayout={event => setRowWidth(event.nativeEvent.layout.width)}
                >
                    {rowWidth > 0 && selectedIndex >= 0 && (
                        <TabBarSelectionIndicator
                            itemWidth={rowWidth / tabs.length}
                            selectedIndex={selectedIndex}
                        />
                    )}
                    {items}
                </View>
            </View>
        </View>
    );
};
