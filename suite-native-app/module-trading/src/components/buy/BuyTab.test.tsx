import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import { mockNetworkIcon, mockNetworkModuleRepository } from '@suite-common/networks/mocks';
import { type QueryClient } from '@suite-common/react-query';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, screen, userEvent } from '@suite-native/test-utils-store';
import { getBuyCatalog, getInfoCatalog } from '@suite-native/trading-fixtures';
import { selectIsTradingBuyEnabled } from '@suite-native/trading-state';
import { createDeferred } from '@trezor/utils';

import { BuyTab } from './BuyTab';
import {
    type PreloadedStatePartial,
    type TradingTestPreloadedState,
    createTradingTestQueryClient,
    renderWithTradingProvider,
} from '../../test-utils/tradingTestUtils';

const services: NativeAnalyticsDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
};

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
        jest.restoreAllMocks();
        (selectIsTradingBuyEnabled as jest.Mock).mockReturnValue(true);
    });

    const renderBuyTab = ({
        queryClient = createTradingTestQueryClient(),
        overrides,
    }: {
        queryClient?: QueryClient;
        overrides?: PreloadedStatePartial<TradingTestPreloadedState>;
    } = {}) =>
        renderWithTradingProvider(<BuyTab />, {
            overrides,
            services: {
                ...services,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
                queryClient,
            },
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

    const expectBuyForm = () => {
        expect(
            screen.getByText(getTranslation('moduleTrading.selectFiat.buy.amountLabel')),
        ).toBeTruthy();
    };

    const expectServerOffline = async () => {
        expect(
            await screen.findByText(getTranslation('tradingAtoms.error.serverOfflineTitle')),
        ).toBeOnTheScreen();
    };

    it('should render Buy skeleton while the buy catalog loads', async () => {
        global.fetch = jest.fn(() => createDeferred<Response>().promise);

        await renderBuyTab({
            queryClient: mockTradingQueryClient({ infoCatalog: getInfoCatalog() }),
        });

        expectSkeleton();
    });

    it('should render Buy skeleton while the coin info loads', async () => {
        global.fetch = jest.fn(() => createDeferred<Response>().promise);

        await renderBuyTab({
            queryClient: mockTradingQueryClient({ buyCatalog: getBuyCatalog() }),
        });

        expectSkeleton();
    });

    it('should render Buy form once both catalogs load', async () => {
        await renderBuyTab();

        expectBuyForm();
    });

    it('should render server error info when the buy catalog fails', async () => {
        failFetch();

        await renderBuyTab({
            queryClient: mockTradingQueryClient({ infoCatalog: getInfoCatalog() }),
        });

        await expectServerOffline();
    });

    it('should render server error info when the coin info fails', async () => {
        failFetch();

        await renderBuyTab({
            queryClient: mockTradingQueryClient({ buyCatalog: getBuyCatalog() }),
        });

        await expectServerOffline();
    });

    it('should refetch the failed catalog and show the skeleton when user presses "Try again" button', async () => {
        failFetch();
        await renderBuyTab({
            queryClient: mockTradingQueryClient({ infoCatalog: getInfoCatalog() }),
        });
        await expectServerOffline();
        global.fetch = jest.fn(() => createDeferred<Response>().promise);

        await act(async () => {
            await userEvent.press(
                screen.getByText(getTranslation('tradingAtoms.error.serverOfflineRetry')),
            );
        });

        expectSkeleton();
        expect(getFetchedPaths()).toEqual(['/api/v3/buy/list']);
    });

    it('should render disabled info when buy is disabled by FFs', async () => {
        (selectIsTradingBuyEnabled as jest.Mock).mockReturnValue(false);
        await renderBuyTab();

        expect(
            screen.getByText(
                getTranslation('tradingAtoms.error.tradingTypeDisabledTitle', {
                    tradingType: 'Buy',
                }),
            ),
        ).toBeOnTheScreen();
    });
});
