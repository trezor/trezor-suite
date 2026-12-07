import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, screen, userEvent } from '@suite-native/test-utils-store';

import { SellTabContent } from './SellTabContent';
import { renderWithTradingProvider } from '../../test-utils/tradingTestUtils';

let mockUseSellData: jest.Mock;
const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () => ({ params: {} }),
}));

jest.mock('../../hooks/sell/useSellData', () => ({
    useSellData: (...params: unknown[]) => mockUseSellData(...params),
}));
jest.mock('@suite-native/trading-state', () => ({
    ...jest.requireActual('@suite-native/trading-state'),
    selectIsTradingSellEnabled: () => true,
}));

jest.mock('../concierge/ConciergeAlert', () => ({
    ConciergeAlert: () => null,
}));

describe('SellTabContent', () => {
    beforeEach(() => {
        mockUseSellData = jest.fn(() => ({
            isLoading: true,
            hasProviders: false,
        }));
    });

    const renderSellTabContent = () =>
        renderWithTradingProvider(<SellTabContent />, {
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
            },
            tradeType: 'sell',
        });

    const expectSkeleton = () => {
        expect(screen.getAllByTestId('BoxSkeleton').length).toBeGreaterThan(0);
    };

    const expectSellForm = () => {
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.sell.title')),
        ).toBeOnTheScreen();
    };

    const expectServerOffline = () => {
        expect(
            screen.getByText(getTranslation('tradingAtoms.error.serverOfflineTitle')),
        ).toBeOnTheScreen();
    };

    it('should render Sell skeleton while the sell catalog loads', async () => {
        mockUseSellData.mockReturnValue({
            isLoading: true,
            hasProviders: false,
        });

        await renderSellTabContent();

        expectSkeleton();
    });

    it('should render Sell form once the sell catalog lists providers', async () => {
        mockUseSellData.mockReturnValue({
            isLoading: false,
            hasProviders: true,
        });

        await renderSellTabContent();

        expectSellForm();
    });

    it('should render server error info when the sell catalog lists no providers', async () => {
        mockUseSellData.mockReturnValue({
            isLoading: false,
            hasProviders: false,
        });

        await renderSellTabContent();

        expectServerOffline();
    });

    it('should reload data when server error info is displayed and user presses "Try again" button', async () => {
        const refetch = jest.fn();
        mockUseSellData.mockReturnValue({
            isLoading: false,
            hasProviders: false,
            refetch,
        });

        const { getByText } = await renderSellTabContent();

        const reloadButton = getByText(getTranslation('tradingAtoms.error.serverOfflineRetry'));

        await act(async () => {
            await userEvent.press(reloadButton);
        });

        expect(refetch).toHaveBeenCalledTimes(1);
    });
});
