import { type RouteProp } from '@react-navigation/native';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import { asDeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { getTranslation } from '@suite-native/intl';
import { type TradingStackParamList, type TradingStackRoutes } from '@suite-native/navigation';
import { accounts } from '@suite-native/trading-fixtures';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { TradingReceiveAccountsPickerScreen } from './TradingReceiveAccountsPickerScreen';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    renderWithTradingProvider,
} from '../test-utils/tradingTestUtils';

let mockRouteParams: {
    symbol: NetworkSymbol;
    tradingType: 'exchange' | 'buy';
} = { symbol: asNetworkSymbol('btc'), tradingType: 'buy' };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () =>
        ({
            params: { ...mockRouteParams },
        }) as RouteProp<TradingStackParamList, TradingStackRoutes.ReceiveAccounts>,
}));

jest.mock('@suite-common/message-system', () => ({
    ...jest.requireActual('@suite-common/message-system'),
    useIsExperimentVariantActive: () => false,
}));

const overridesWithAccounts = (
    preloadedAccounts: Account[],
): PreloadedStatePartial<TradingTestPreloadedState> => ({
    device: {
        devices: [],
        selectedDevice: {
            key: asDeviceKey('device-key'),
            state: {
                staticSessionId: '1@2:3',
            },
            connected: true,
            available: true,
            remember: true,
        },
    },
    wallet: {
        accounts: preloadedAccounts,
    },
});

describe('TradingReceiveAccountsPickerScreen', () => {
    let unmount: (() => void) | undefined;

    const renderScreen = async (overrides: PreloadedStatePartial<TradingTestPreloadedState>) => {
        const result = await renderWithTradingProvider(<TradingReceiveAccountsPickerScreen />, {
            tradeType: mockRouteParams.tradingType,
            overrides,
            services: { networks: mockNetworksServices() },
        });

        ({ unmount } = result);

        return result;
    };

    afterEach(async () => {
        if (unmount) {
            await unmount();
            unmount = undefined;
        }
    });

    it('should render the empty-state title when no account exists', async () => {
        mockRouteParams = { symbol: asNetworkSymbol('btc'), tradingType: 'buy' };

        const { getByText } = await renderScreen(overridesWithAccounts([]));

        expect(
            getByText(getTranslation('moduleTrading.accountScreen.accountEmpty.title')),
        ).toBeTruthy();
    });

    it('should render account list with accounts', async () => {
        mockRouteParams = { symbol: asNetworkSymbol('btc'), tradingType: 'buy' };

        const { getByText } = await renderScreen(overridesWithAccounts(accounts));

        expect(getByText(accounts[0]?.accountLabel ?? '')).toBeTruthy();
    });

    it('should render account list with accounts for exchange', async () => {
        mockRouteParams = { symbol: asNetworkSymbol('btc'), tradingType: 'exchange' };

        const { getByText } = await renderScreen(overridesWithAccounts(accounts));

        expect(getByText(accounts[0]?.accountLabel ?? '')).toBeTruthy();
    });

    it('should render empty state when no account exist', async () => {
        mockRouteParams = { symbol: asNetworkSymbol('btc'), tradingType: 'buy' };

        const { getByText } = await renderScreen(overridesWithAccounts([]));

        expect(
            getByText(getTranslation('moduleTrading.accountScreen.accountEmpty.title')),
        ).toBeTruthy();
    });

    it('should render the activation button when no account exists', async () => {
        mockRouteParams = { symbol: asNetworkSymbol('btc'), tradingType: 'buy' };

        const { getByText } = await renderScreen(overridesWithAccounts([]));

        expect(
            getByText(
                getTranslation('moduleTrading.accountScreen.accountEmpty.activate', {
                    network: 'Bitcoin',
                }),
            ),
        ).toBeTruthy();
    });
});
