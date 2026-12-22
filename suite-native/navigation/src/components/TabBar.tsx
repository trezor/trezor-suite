import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { Box } from '@suite-native/atoms';
import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AppTabsRoutes } from '../routes';
import { type TabsOptions } from '../types';
import { SideTabBarPortal } from './SideBar/SideTabBarPortal';
import { SideTabButton } from './SideBar/SideTabButton';
import { useSideBarEdge } from './SideBar/sideBarContexts';
import { TabBarItem } from './TabBarItem';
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
    backgroundColor: utils.colors.elementFillElevated,
    ...utils.boxShadows.medium,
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

    const bar = (
        <Box
            style={
                edge
                    ? applyStyle(sideTabBarStyle)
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
