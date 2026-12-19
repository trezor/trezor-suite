import { QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type BuyCatalog,
    type TradingRootState,
    type TradingTransactionBuy,
    tradeApi,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';

import { useBuyDetailTrade } from './useBuyDetailTrade';

const TRANSACTION_ID = 'payment-1';

const BUY_CATALOG: BuyCatalog = {
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
    providerInfos: {
        provider1: {
            name: 'provider1',
            brandName: 'Brand',
            companyName: 'Company 1',
            logo: 'logo1',
            statusUrl: 'https://example.com/status',
            isActive: true,
            tradedCoins: [],
            tradedFiatCurrencies: [],
            paymentMethods: [],
            supportedCountries: [],
            supportedSubdivisions: {},
        },
    },
};

const mockTrade = (exchange: string): TradingTransactionBuy => ({
    tradeType: 'buy',
    date: '2026-12-18T10:00:00.000Z',
    key: TRANSACTION_ID,
    selectedAccountKey: undefined,
    receiveAccountKey: undefined,
    data: { paymentId: TRANSACTION_ID, exchange, status: 'SUBMITTED' },
});

const renderTrade = (trade: TradingTransactionBuy) => {
    const preloadedState: TradingRootState = {
        wallet: {
            trading: {
                ...tradingInitialState,
                trades: [trade],
                buy: { ...tradingInitialState.buy, transactionId: TRANSACTION_ID },
            },
        },
    };
    const queryClient = mockTradingQueryClient({ buyCatalog: BUY_CATALOG });
    const { services } = createTestCompositionRoot<void, TradingRootState>({
        preloadedState,
        reducer: { wallet: (wallet = preloadedState.wallet) => wallet },
    });

    return renderHookWithStoreProvider(useBuyDetailTrade, {
        services,
        wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });
};

describe(useBuyDetailTrade.name, () => {
    it('returns the saved trade with the provider it was made at', () => {
        const trade = mockTrade('provider1');

        const { result } = renderTrade(trade);

        expect(result.current).toEqual({
            trade,
            provider: BUY_CATALOG.providerInfos.provider1,
            providerName: 'Brand',
            providerLogoUrl: tradeApi.getProviderLogoUrl('logo1'),
            statusUrl: 'https://example.com/status',
        });
    });

    it('returns an empty provider name when the catalog does not list the provider', () => {
        const trade = mockTrade('unlisted');

        const { result } = renderTrade(trade);

        expect(result.current).toEqual({
            trade,
            provider: undefined,
            providerName: '',
            providerLogoUrl: undefined,
            statusUrl: undefined,
        });
    });
});
