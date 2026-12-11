import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { type QueryClient } from '@suite-common/react-query';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, screen, userEvent } from '@suite-native/test-utils-store';
import { getInfoCatalog, getSellCatalog } from '@suite-native/trading-fixtures';
import { createDeferred } from '@trezor/utils';

import { SellTabContent } from './SellTabContent';
import {
    createTradingTestQueryClient,
    renderWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () => ({ params: {} }),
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
        jest.restoreAllMocks();
    });

    const renderSellTabContent = (queryClient: QueryClient = createTradingTestQueryClient()) =>
        renderWithTradingProvider(<SellTabContent />, {
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
                queryClient,
            },
            tradeType: 'sell',
        });

    const getFetchedPaths = () =>
        jest.mocked(global.fetch).mock.calls.map(([url]) => new URL(url as string).pathname);

    const failFetch = () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        global.fetch = jest.fn(() => Promise.reject(new Error('offline')));
    };

    const expectSkeleton = () => {
        expect(screen.getAllByTestId('BoxSkeleton').length).toBeGreaterThan(0);
    };

    const expectSellForm = () => {
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.sell.title')),
        ).toBeOnTheScreen();
    };

    const expectServerOffline = async () => {
        expect(
            await screen.findByText(getTranslation('tradingAtoms.error.serverOfflineTitle')),
        ).toBeOnTheScreen();
    };

    it('should render Sell skeleton while the sell catalog loads', async () => {
        global.fetch = jest.fn(() => createDeferred<Response>().promise);

        await renderSellTabContent(mockTradingQueryClient({ infoCatalog: getInfoCatalog() }));

        expectSkeleton();
    });

    it('should render Sell form once both catalogs load', async () => {
        await renderSellTabContent();

        expectSellForm();
    });

    it('should render server error info when the coin info fails', async () => {
        failFetch();

        await renderSellTabContent(mockTradingQueryClient({ sellCatalog: getSellCatalog() }));

        await expectServerOffline();
    });

    it('should refetch the failed catalog and show the skeleton when user presses "Try again" button', async () => {
        failFetch();
        await renderSellTabContent(mockTradingQueryClient({ infoCatalog: getInfoCatalog() }));
        await expectServerOffline();
        global.fetch = jest.fn(() => createDeferred<Response>().promise);

        await act(async () => {
            await userEvent.press(
                screen.getByText(getTranslation('tradingAtoms.error.serverOfflineRetry')),
            );
        });

        expectSkeleton();
        expect(getFetchedPaths()).toEqual(['/api/v3/sell/list']);
    });
});
