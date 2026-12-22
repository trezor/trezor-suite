import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import type { NavigationState } from '@react-navigation/routers';

import { navigationContainerRef } from './components/NavigationContainerWithAnalytics';
import { type AppTabsParamList, type RootStackParamList } from './navigators';
import {
    AppTabsRoutes,
    DeviceOnboardingStackRoutes,
    HomeStackRoutes,
    RootStackRoutes,
    SettingsStackRoutes,
} from './routes';

export type AppNavigationState = NavigationState<AppTabsParamList>;

/**
 * Recursively get the most specific active route name from the hierarchy of navigation states.
 */
export const getActiveRouteName = (state: AppNavigationState): string | undefined => {
    if (!state?.routes || state.index == null) return undefined;

    const { routes, index } = state;
    // @ts-expect-error: noUncheckedIndexedAccess
    const route: (typeof routes)[number] = routes[index];

    if (route.state) return getActiveRouteName(route.state as AppNavigationState);

    const nestedScreenName =
        route.params && 'screen' in route.params ? route.params.screen : undefined;

    return nestedScreenName ?? route.name;
};

export const checkIsRouteAnyOf = (routeList: string[], route?: string): boolean => {
    if (!route) return false;

    return routeList.includes(route);
};

export const checkIsActiveRouteAnyOf = (routeList: string[]): boolean => {
    if (!navigationContainerRef.isReady()) return false;

    return checkIsRouteAnyOf(
        routeList,
        getActiveRouteName(navigationContainerRef.getState() as AppNavigationState),
    );
};

export const checkIsDeviceOnboardingFocused = () => {
    const DEVICE_ONBOARDING_ROUTES = [
        RootStackRoutes.DeviceOnboardingStack,
        ...Object.keys(DeviceOnboardingStackRoutes),
    ];

    return checkIsActiveRouteAnyOf(DEVICE_ONBOARDING_ROUTES);
};

export const checkIsHomeStackFocused = () => {
    const HOME_ROUTES = [HomeStackRoutes.Home, AppTabsRoutes.HomeStack];

    return checkIsActiveRouteAnyOf(HOME_ROUTES);
};

const browsingRoutes = new Set<RootStackRoutes>([
    RootStackRoutes.AppTabs,
    RootStackRoutes.ActivityCenterStack,
    RootStackRoutes.AccountOverview,
    RootStackRoutes.AccountDetailStack,
    RootStackRoutes.AssetsStack,
    RootStackRoutes.TransactionDetailStack,
]);

const settingsWithTabs = new Set<string>([
    SettingsStackRoutes.SettingsPreferences,
    SettingsStackRoutes.SettingsViewOnly,
    SettingsStackRoutes.SettingsNetworks,
    SettingsStackRoutes.SettingsAdvanced,
    SettingsStackRoutes.SettingsExperimental,
    SettingsStackRoutes.SettingsPrivacy,
    SettingsStackRoutes.SettingsSecurity,
    SettingsStackRoutes.SettingsSupport,
    SettingsStackRoutes.SettingsTrading,
]);

// Switching tabs removes the entire stack above AppTabs. Never skip a form or
// confirmation, even when a browsing screen is pushed on top of it.
export const canShowSideTabs = (routes: NavigationState<RootStackParamList>['routes']) =>
    routes[0]?.name === RootStackRoutes.AppTabs &&
    routes.every(route => {
        if (route.name === RootStackRoutes.SettingsScreenStack) {
            if (route.state) {
                return route.state.routes.every(screen => settingsWithTabs.has(screen.name));
            }

            // React Navigation initially carries the destination in params, before the child stack mounts.
            const initialScreen = getFocusedRouteNameFromRoute(route);

            return !!initialScreen && settingsWithTabs.has(initialScreen);
        }

        return browsingRoutes.has(route.name);
    });
