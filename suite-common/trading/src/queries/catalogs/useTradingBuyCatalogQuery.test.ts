import {
    type BuyCryptoPaymentMethod,
    type BuyListResponse,
    type BuyProviderInfo,
    type CryptoId,
    type FiatCurrenciesProps,
} from 'invity-api';

import { type NetworkSymbol } from '@suite-common/networks';
import { renderHookWithQueryClient } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@suite-common/wallet-config';

import {
    type TradingBuyCatalog,
    fetchTradingBuyCatalog,
    getTradingBuyCatalogQueryOptions,
    hasTradingBuyProviders,
    useIsTradingBuyAvailableForNetworkSymbol,
} from './useTradingBuyCatalogQuery';
import { mockTradingQueryClient } from '../../../mocks';
import { tradeApi } from '../../tradeApi';

const mockBuyList = (buyList: Partial<BuyListResponse> = {}): BuyListResponse => ({
    country: 'CZ',
    suggestedFiatCurrency: 'CZK',
    providers: [],
    defaultAmountsOfFiatCurrencies: { czk: 2500 } as FiatCurrenciesProps,
    ...buyList,
});

const mockProvider = (provider: Partial<BuyProviderInfo> = {}): BuyProviderInfo => ({
    name: 'provider1',
    companyName: 'Company 1',
    tradedCoins: ['bitcoin'] as CryptoId[],
    tradedFiatCurrencies: ['EUR'],
    logo: 'logo1',
    isActive: true,
    paymentMethods: [] as BuyCryptoPaymentMethod[],
    supportedCountries: [],
    supportedSubdivisions: {},
    ...provider,
});

describe('fetchTradingBuyCatalog', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('stores the catalog with lookups in place of the lists', async () => {
        const provider1 = mockProvider();
        const provider2 = mockProvider({
            name: 'provider2',
            tradedCoins: ['bitcoin', 'ethereum'] as CryptoId[],
            tradedFiatCurrencies: ['EUR', 'USD'],
        });
        jest.spyOn(tradeApi, 'getBuyList').mockResolvedValue(
            mockBuyList({ providers: [provider1, provider2] }),
        );

        await expect(fetchTradingBuyCatalog()).resolves.toEqual({
            buyInfo: expect.objectContaining({
                country: 'CZ',
                providers: [provider1, provider2],
                defaultAmountsOfFiatCurrencies: new Map([['czk', '2500']]),
            }),
            providerInfos: { provider1, provider2 },
            supportedFiatCurrencies: new Set(['eur', 'usd']),
            supportedCryptoCurrencies: new Set(['bitcoin', 'ethereum']),
        });
    });

    it('loads a catalog without providers', async () => {
        jest.spyOn(tradeApi, 'getBuyList').mockResolvedValue(mockBuyList());

        await expect(fetchTradingBuyCatalog()).resolves.toEqual(
            expect.objectContaining({
                providerInfos: {},
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(),
            }),
        );
    });

    it('rejects when the request fails', async () => {
        const error = new Error('offline');
        jest.spyOn(tradeApi, 'getBuyList').mockRejectedValue(error);

        await expect(fetchTradingBuyCatalog()).rejects.toBe(error);
    });

    it('rejects an error body without a provider list', async () => {
        jest.spyOn(tradeApi, 'getBuyList').mockResolvedValue({
            error: 'Server error',
        } as unknown as BuyListResponse);

        await expect(fetchTradingBuyCatalog()).rejects.toThrow('Buy catalog has no provider list');
    });
});

const mockBuyCatalog = (cryptoIds: string[], providers = [mockProvider()]): TradingBuyCatalog => ({
    buyInfo: { ...mockBuyList({ providers }), defaultAmountsOfFiatCurrencies: new Map() },
    providerInfos: Object.fromEntries(providers.map(provider => [provider.name, provider])),
    supportedFiatCurrencies: new Set(),
    supportedCryptoCurrencies: new Set(cryptoIds as CryptoId[]),
});

describe('hasTradingBuyProviders', () => {
    it('is true once the buy catalog lists a provider', () => {
        expect(hasTradingBuyProviders(mockBuyCatalog([]))).toBe(true);
    });

    it('is false for a catalog without providers or no catalog', () => {
        expect(hasTradingBuyProviders(mockBuyCatalog([], []))).toBe(false);
        expect(hasTradingBuyProviders(undefined)).toBe(false);
    });
});

describe('useIsTradingBuyAvailableForNetworkSymbol', () => {
    const btc = asNetworkSymbol('btc');
    const zec = asNetworkSymbol('zec');

    const renderIsBuyAvailable = (
        buyCatalog: TradingBuyCatalog | undefined,
        networkSymbol: NetworkSymbol = zec,
    ) => {
        const queryClient = mockTradingQueryClient();
        if (buyCatalog) {
            queryClient.setQueryData(getTradingBuyCatalogQueryOptions().queryKey, buyCatalog);
        } else {
            jest.spyOn(tradeApi, 'getBuyList').mockReturnValue(new Promise(() => {}));
        }

        return renderHookWithQueryClient(
            () => useIsTradingBuyAvailableForNetworkSymbol(networkSymbol),
            { queryClient },
        ).result.current;
    };

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('follows the loaded catalog', () => {
        expect(renderIsBuyAvailable(mockBuyCatalog(['bitcoin']), btc)).toBe(true);
        expect(renderIsBuyAvailable(mockBuyCatalog(['bitcoin']), zec)).toBe(false);
    });

    it('does not count a token as its native coin', () => {
        const buyCatalog = mockBuyCatalog(['ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48']);

        expect(renderIsBuyAvailable(buyCatalog, asNetworkSymbol('eth'))).toBe(false);
    });

    it('keeps buying available while the catalog loads', () => {
        expect(renderIsBuyAvailable(undefined)).toBe(true);
    });

    it('keeps buying available when the catalog lists no providers', () => {
        expect(renderIsBuyAvailable(mockBuyCatalog([], []))).toBe(true);
    });
});
