import { deviceInitialState } from '@suite-common/device';
import { mockGeolocationStateInCountry } from '@suite-common/geolocation/mocks';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { AppTabsRoutes, ReceiveStackRoutes, RootStackRoutes } from '@suite-native/navigation';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useEarnNoBalanceActions } from './useEarnNoBalanceActions';

const mockNavigation = { popTo: jest.fn(), navigate: jest.fn() };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));

const accountKey = mockAccountKey({ symbol: asNetworkSymbol('eth') });
const tokenContract = toTokenAddress('0x0000000000000000000000000000000000000001');
const device = mockSuiteDevice();
const compromisedDevice = {
    ...device,
    authenticityChecks: {
        firmwareRevision: { success: false, error: 'revision-mismatch' },
        firmwareHash: { success: true },
    },
} as const;

type RenderOptions = {
    isRegionRestricted?: boolean;
    selectedDevice?: typeof device;
};

const renderNoBalanceActions = ({
    isRegionRestricted = false,
    selectedDevice = device,
}: RenderOptions = {}) =>
    renderHookWithStoreProvider(() => useEarnNoBalanceActions({ accountKey, tokenContract }), {
        preloadedState: {
            device: { ...deviceInitialState, selectedDevice },
            appSettings: { isFirmwareRevisionCheckEnabled: true },
            messageSystem: mockMessageSystemStateWithFeatureFlags(
                {
                    [Feature.regions.presenceRestriction]: isRegionRestricted,
                    [Feature.firmwareRevisionCheckMobile]: true,
                },
                { [Feature.regions.presenceRestriction]: { countries: ['US'] } },
            ),
            geolocation: mockGeolocationStateInCountry('US'),
            wallet: { trading: { residence: { wasOnboardingVisited: false } } },
        },
    });

describe(useEarnNoBalanceActions.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('allows receiving the selected token but disables trading in restricted regions', async () => {
        const { result } = await renderNoBalanceActions({ isRegionRestricted: true });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        result.current.handleReceivePress?.();
        expect(mockNavigation.navigate).toHaveBeenCalledWith(RootStackRoutes.ReceiveStack, {
            screen: ReceiveStackRoutes.ReceiveAddress,
            params: { accountKey, tokenContract, closeActionType: 'close' },
        });
    });

    it.each([
        ['handleBuyPress', 'buy'],
        ['handleSwapPress', 'exchange'],
    ] as const)('opens the correct trading flow for %s', async (action, tradingType) => {
        const { result } = await renderNoBalanceActions();

        result.current[action]?.();

        expect(mockNavigation.popTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: { tradingType },
        });
    });

    it('blocks receiving after a hard firmware authenticity failure', async () => {
        const { result } = await renderNoBalanceActions({ selectedDevice: compromisedDevice });

        expect(result.current.handleReceivePress).toBeUndefined();
    });
});
