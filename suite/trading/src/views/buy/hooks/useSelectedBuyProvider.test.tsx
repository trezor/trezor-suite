import { QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import {
    type BuyCatalog,
    type BuyFormRootState,
    buyFormActions,
    tradeApi,
    tradingBuyActions,
    tradingFormsReducer,
} from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';

import { useSelectedBuyProvider } from './useSelectedBuyProvider';

const renderProvider = (buyCatalog?: BuyCatalog) => {
    const queryClient = mockTradingQueryClient({ buyCatalog });
    const { services } = createTestCompositionRoot<void, BuyFormRootState>({
        reducer: { tradingForms: tradingFormsReducer },
    });
    const selectProvider = (exchange: string) =>
        act(() => {
            services.store.dispatch(
                buyFormActions.quoteSelected({
                    quote: { exchange, paymentMethod: 'creditCard' },
                    receive: { type: 'external', address: 'external' },
                }),
            );
        });

    const { result } = renderHookWithStoreProvider(useSelectedBuyProvider, {
        services,
        wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });

    return { result, selectProvider, store: services.store };
};

afterEach(() => {
    jest.restoreAllMocks();
});

it('shows a placeholder while the selected provider catalog loads', () => {
    jest.spyOn(tradeApi, 'getBuyList').mockReturnValue(new Promise(() => {}));
    const { result, selectProvider } = renderProvider();

    expect(result.current.isLoading).toBe(false);
    selectProvider('provider1');
    expect(result.current).toMatchObject({ name: 'provider1', isLoading: true });
});

it('updates display and legal details when the selected quote changes or is cleared', () => {
    const provider = {
        isActive: true,
        tradedCoins: [],
        tradedFiatCurrencies: [],
        paymentMethods: [],
        supportedCountries: [],
        supportedSubdivisions: {},
        logo: 'logo1',
    };
    const { result, selectProvider, store } = renderProvider({
        buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
        supportedCryptoCurrencies: new Set(),
        supportedFiatCurrencies: new Set(),
        providerInfos: {
            provider1: {
                ...provider,
                name: 'provider1',
                brandName: 'Brand',
                companyName: 'Company 1',
                termsUrl: 'https://example.com/terms',
            },
            provider2: { ...provider, name: 'provider2', companyName: 'Company 2' },
        },
    });

    selectProvider('provider1');
    expect(result.current).toMatchObject({
        name: 'Company 1',
        termsUrl: 'https://example.com/terms',
        isLoading: false,
    });
    selectProvider('provider2');
    expect(result.current).toMatchObject({ name: 'Company 2', termsUrl: undefined });
    selectProvider('unknown');
    expect(result.current).toMatchObject({ name: 'unknown', isLoading: true });
    act(() => {
        store.dispatch(tradingBuyActions.clearQuotesAndParams());
    });
    expect(result.current).toMatchObject({ name: '', isLoading: false });
});
