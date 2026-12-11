import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, screen, userEvent } from '@suite-native/test-utils-store';
import { selectIsTradingBuyEnabled } from '@suite-native/trading-state';

import { BuyTab } from './BuyTab';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    renderWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

let mockUseTradingBuyData: jest.Mock;
const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

jest.mock('../../hooks/buy/useBuyData', () => ({
    useBuyData: (...params: unknown[]) => mockUseTradingBuyData(...params),
}));

jest.mock('@suite-native/trading-state', () => ({
    ...jest.requireActual('@suite-native/trading-state'),
    selectIsTradingBuyEnabled: jest.fn(),
}));

jest.mock('../concierge/ConciergeAlert', () => ({
    ConciergeAlert: () => null,
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
    useRoute: () => ({ params: {} }),
}));

describe('BuyTab', () => {
    beforeEach(() => {
        mockUseTradingBuyData = jest.fn(() => ({ isLoading: true, hasProviders: false }));
        (selectIsTradingBuyEnabled as jest.Mock).mockReturnValue(true);
    });

    const renderBuyTab = (overrides?: PreloadedStatePartial<TradingTestPreloadedState>) =>
        renderWithTradingProvider(<BuyTab />, {
            overrides,
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
            },
        });

    const expectSkeleton = () => {
        expect(screen.getAllByTestId('BoxSkeleton').length).toBeGreaterThan(0);
    };

    const expectBuyForm = () => {
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel')),
        ).toBeTruthy();
    };

    const expectServerOffline = () => {
        expect(screen.getByText("It's not you, it's us.")).toBeTruthy();
    };

    it('should render Buy skeleton while the buy catalog loads', async () => {
        mockUseTradingBuyData.mockReturnValue({ isLoading: true, hasProviders: false });

        await renderBuyTab();

        expectSkeleton();
    });

    it('should render Buy form once the buy catalog lists providers', async () => {
        mockUseTradingBuyData.mockReturnValue({ isLoading: false, hasProviders: true });

        await renderBuyTab();

        expectBuyForm();
    });

    it('should render server error info when the buy catalog lists no providers', async () => {
        mockUseTradingBuyData.mockReturnValue({ isLoading: false, hasProviders: false });

        await renderBuyTab();

        expectServerOffline();
    });

    it('should reload data when server error info is displayed and user presses "Try again" button', async () => {
        const refetch = jest.fn();
        mockUseTradingBuyData.mockReturnValue({ isLoading: false, hasProviders: false, refetch });

        const { getByText } = await renderBuyTab();

        const reloadButton = getByText(getTranslation('tradingAtoms.error.serverOfflineRetry'));

        await act(async () => {
            await userEvent.press(reloadButton);
        });

        expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('should render disabled info when buy is disabled by FFs', async () => {
        (selectIsTradingBuyEnabled as jest.Mock).mockReturnValue(false);
        const { getByText } = await renderBuyTab();

        expect(
            getByText(
                getTranslation('tradingAtoms.error.tradingTypeDisabledTitle', {
                    tradingType: 'Buy',
                }),
            ),
        ).toBeOnTheScreen();
    });
});
