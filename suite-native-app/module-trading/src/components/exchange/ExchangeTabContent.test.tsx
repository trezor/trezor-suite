import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, screen, userEvent } from '@suite-native/test-utils-store';

import { ExchangeTabContent } from './ExchangeTabContent';
import { renderWithTradingProvider } from '../../test-utils/tradingTestUtils';

let mockUseTradingExchangeData: jest.Mock;
const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

jest.mock('../../hooks/exchange/useExchangeData', () => ({
    useExchangeData: (...params: unknown[]) => mockUseTradingExchangeData(...params),
}));

jest.mock('@suite-native/trading-state', () => ({
    ...jest.requireActual('@suite-native/trading-state'),
    selectIsTradingExchangeEnabled: () => true,
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
    useRoute: () => ({ params: {} }),
}));

describe('ExchangeTab', () => {
    beforeEach(() => {
        mockUseTradingExchangeData = jest.fn(() => ({
            isLoading: true,
            hasProviders: false,
        }));
    });

    const renderExchangeTab = () =>
        renderWithTradingProvider(<ExchangeTabContent />, {
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
            },
            tradeType: 'exchange',
        });

    const expectSkeleton = () => {
        expect(screen.getAllByTestId('BoxSkeleton').length).toBeGreaterThan(0);
    };

    const expectExchangeForm = () => {
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel')),
        ).toBeOnTheScreen();
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.sell.amountLabel')),
        ).toBeOnTheScreen();
    };

    const expectServerOffline = () => {
        expect(screen.getByText("It's not you, it's us.")).toBeOnTheScreen();
    };

    it('should render Exchange skeleton while the exchange catalog loads', async () => {
        mockUseTradingExchangeData.mockReturnValue({
            isLoading: true,
            hasProviders: false,
        });

        await renderExchangeTab();

        expectSkeleton();
    });

    it('should render Exchange form once the exchange catalog lists providers', async () => {
        mockUseTradingExchangeData.mockReturnValue({
            isLoading: false,
            hasProviders: true,
        });

        await renderExchangeTab();

        expectExchangeForm();
    });

    it('should render server error info when the exchange catalog lists no providers', async () => {
        mockUseTradingExchangeData.mockReturnValue({
            isLoading: false,
            hasProviders: false,
        });

        await renderExchangeTab();

        expectServerOffline();
    });

    it('should reload data when server error info is displayed and user presses "Try again" button', async () => {
        const refetch = jest.fn();
        mockUseTradingExchangeData.mockReturnValue({
            isLoading: false,
            hasProviders: false,
            refetch,
        });

        const { getByText } = await renderExchangeTab();

        const reloadButton = getByText(getTranslation('tradingAtoms.error.serverOfflineRetry'));

        await act(async () => {
            await userEvent.press(reloadButton);
        });

        expect(refetch).toHaveBeenCalledTimes(1);
    });
});
