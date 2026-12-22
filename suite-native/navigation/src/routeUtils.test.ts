import { mockAccountKey } from '@suite-common/wallet-types/mocks';

import { navigationContainerRef } from './components/NavigationContainerWithAnalytics';
import {
    canShowSideTabs,
    checkIsActiveRouteAnyOf,
    checkIsHomeStackFocused,
    getSideTabCount,
} from './routeUtils';
import {
    AccountDetailStackRoutes,
    ActivityCenterStackRoutes,
    AppTabsRoutes,
    DeviceOnboardingStackRoutes,
    HomeStackRoutes,
    RootStackRoutes,
    SettingsStackRoutes,
} from './routes';
import { MAX_SIDE_TABS } from './utils/sideBarLayout';

jest.mock('./components/NavigationContainerWithAnalytics', () => ({
    navigationContainerRef: {
        getState: jest.fn(),
        isReady: jest.fn().mockReturnValue(true),
    },
}));

const mockedNavigationContainerRef = navigationContainerRef as jest.Mocked<
    typeof navigationContainerRef
>;

describe('Navigation Utils', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('checkIsActiveRouteAnyOf', () => {
        it('check is home stack focused', () => {
            mockedNavigationContainerRef.getState.mockReturnValue({
                stale: false,
                type: 'stack',
                key: 'stack-test1',
                index: 0,
                routeNames: [
                    RootStackRoutes.OnboardingStack,
                    RootStackRoutes.AppTabs,
                    RootStackRoutes.AccountDetailStack,
                ],
                routes: [
                    {
                        name: RootStackRoutes.AppTabs,
                        params: { screen: 'Home' },
                        key: 'AppTabs-test1',
                    },
                ],
            });

            const result = checkIsHomeStackFocused();

            expect(result).toBe(true);
        });

        it('should return false when active route does not match any of the provided routes', () => {
            mockedNavigationContainerRef.getState.mockReturnValue({
                stale: false,
                type: 'stack',
                key: 'stack-test2',
                index: 0,
                routeNames: [RootStackRoutes.AppTabs, RootStackRoutes.AccountDetailStack],
                routes: [
                    {
                        name: RootStackRoutes.AccountDetailStack,
                        key: 'AccountDetailStack-test2',
                    },
                ],
            });

            const routeList = [
                RootStackRoutes.OnboardingStack,
                RootStackRoutes.AuthorizeDeviceStack,
            ];
            const result = checkIsActiveRouteAnyOf(routeList);

            expect(result).toBe(false);
        });

        it('should return true for DeviceOnboardingStackRoutes', () => {
            mockedNavigationContainerRef.getState.mockReturnValue({
                stale: false,
                type: 'stack',
                key: 'stack-test4',
                index: 0,
                routeNames: [DeviceOnboardingStackRoutes.DeviceDisconnected],
                routes: [
                    {
                        name: DeviceOnboardingStackRoutes.DeviceDisconnected,
                        key: 'ConnectAndUnlockDevice-test4',
                    },
                ],
            });

            const routeList = [
                DeviceOnboardingStackRoutes.DeviceDisconnected,
                DeviceOnboardingStackRoutes.DeviceVisualCheck,
            ];
            const result = checkIsActiveRouteAnyOf(routeList);

            expect(result).toBe(true);
        });

        it('should return true for HomeStackRoutes', () => {
            mockedNavigationContainerRef.getState.mockReturnValue({
                stale: false,
                type: 'stack',
                key: 'stack-test5',
                index: 0,
                routeNames: [HomeStackRoutes.Home],
                routes: [
                    {
                        name: HomeStackRoutes.Home,
                        key: 'Home-test5',
                    },
                ],
            });

            const routeList = [HomeStackRoutes.Home];
            const result = checkIsActiveRouteAnyOf(routeList);

            expect(result).toBe(true);
        });

        it('should handle multiple routes in navigation stack and check the last one', () => {
            mockedNavigationContainerRef.getState.mockReturnValue({
                stale: false,
                type: 'stack',
                key: 'stack-test6',
                index: 2,
                routeNames: [
                    RootStackRoutes.AppTabs,
                    RootStackRoutes.OnboardingStack,
                    RootStackRoutes.AuthorizeDeviceStack,
                ],
                routes: [
                    {
                        name: RootStackRoutes.OnboardingStack,
                        key: 'OnboardingStack-test6-2',
                    },
                    {
                        name: RootStackRoutes.AuthorizeDeviceStack,
                        key: 'AuthorizeDeviceStack-test6-3',
                    },
                    {
                        name: RootStackRoutes.AppTabs,
                        key: 'AppTabs-test6-1',
                    },
                ],
            });

            const routeList = [RootStackRoutes.AuthorizeDeviceStack];
            const result = checkIsActiveRouteAnyOf(routeList);

            expect(result).toBe(false);
        });
    });
});

describe('canShowSideTabs', () => {
    const tabs = {
        key: 'tabs',
        name: RootStackRoutes.AppTabs,
        params: { screen: AppTabsRoutes.Settings },
    } as const;
    const networks = {
        key: 'settings',
        name: RootStackRoutes.SettingsScreenStack,
        params: { screen: SettingsStackRoutes.SettingsNetworks },
    } as const;

    it('keeps tabs available when opening Networks and when returning from its editor', () => {
        expect(canShowSideTabs([tabs, networks])).toBe(true);
        expect(
            canShowSideTabs([
                tabs,
                {
                    ...networks,
                    state: { routes: [{ name: SettingsStackRoutes.SettingsNetworks }] },
                },
            ]),
        ).toBe(true);
    });

    it('allows browsing an account but protects the rename sheet in account settings', () => {
        const accountKey = mockAccountKey();
        const overview = {
            key: 'overview',
            name: RootStackRoutes.AccountOverview,
            params: { accountKey },
        } as const;

        expect(canShowSideTabs([tabs, overview])).toBe(true);
        expect(
            canShowSideTabs([
                tabs,
                overview,
                {
                    key: 'accountSettings',
                    name: RootStackRoutes.AccountDetailStack,
                    params: {
                        screen: AccountDetailStackRoutes.AccountSettings,
                        params: { accountKey },
                    },
                },
            ]),
        ).toBe(false);
    });

    it('does not allow a tab switch to bypass a pending editor even under another detail', () => {
        expect(
            canShowSideTabs([
                tabs,
                {
                    ...networks,
                    state: {
                        routes: [
                            { name: SettingsStackRoutes.SettingsNetworks },
                            { name: SettingsStackRoutes.SettingsNetworkBackends },
                        ],
                    },
                },
                {
                    key: 'activity',
                    name: RootStackRoutes.ActivityCenterStack,
                    params: { screen: ActivityCenterStackRoutes.ActivityCenter },
                },
            ]),
        ).toBe(false);
    });
});

describe('getSideTabCount', () => {
    const tabs = { key: 'tabs', name: RootStackRoutes.AppTabs } as const;

    it('counts the mounted tabs', () => {
        const routes = [
            AppTabsRoutes.HomeStack,
            AppTabsRoutes.AccountsStack,
            AppTabsRoutes.Settings,
        ];

        expect(
            getSideTabCount([{ ...tabs, state: { routes: routes.map(name => ({ name })) } }]),
        ).toBe(routes.length);
    });

    it('reserves room for all tabs until the tab navigator mounts', () => {
        expect(getSideTabCount([tabs])).toBe(MAX_SIDE_TABS);
    });
});
