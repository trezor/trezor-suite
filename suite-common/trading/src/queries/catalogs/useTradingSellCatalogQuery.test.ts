import { type CryptoId, type SellListResponse, type SellProviderInfo } from 'invity-api';

import {
    type TradingSellCatalog,
    fetchTradingSellCatalog,
    getCachedTradingSellProvider,
    getTradingSellCatalogQueryOptions,
    hasTradingSellProviders,
} from './useTradingSellCatalogQuery';
import { mockTradingQueryClient } from '../../../mocks';
import { tradeApi } from '../../tradeApi';

const mockSellList = (sellList: Partial<SellListResponse> = {}): SellListResponse => ({
    country: 'CZ',
    providers: [],
    ...sellList,
});

const mockProvider = (provider: Partial<SellProviderInfo> = {}): SellProviderInfo => ({
    name: 'provider1',
    companyName: 'Company 1',
    logo: 'logo1',
    isActive: true,
    tradedCoins: ['bitcoin'] as CryptoId[],
    tradedFiatCurrencies: ['EUR'],
    type: 'Fiat',
    supportedCountries: [],
    supportedSubdivisions: {},
    ...provider,
});

const mockSellCatalog = (providers = [mockProvider()]): TradingSellCatalog => ({
    providerInfos: Object.fromEntries(providers.map(provider => [provider.name, provider])),
    supportedFiatCurrencies: new Set(),
    supportedCryptoCurrencies: new Set(),
    country: 'CZ',
});

describe('fetchTradingSellCatalog', () => {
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
        jest.spyOn(tradeApi, 'getSellList').mockResolvedValue(
            mockSellList({
                providers: [provider1, provider2],
                subdivision: 'CZ-10',
                suggestedFiatCurrency: 'CZK',
            }),
        );

        await expect(fetchTradingSellCatalog()).resolves.toEqual({
            providerInfos: { provider1, provider2 },
            supportedFiatCurrencies: new Set(['eur', 'usd']),
            supportedCryptoCurrencies: new Set(['bitcoin', 'ethereum']),
            country: 'CZ',
            countrySubdivision: 'CZ-10',
            suggestedFiatCurrency: 'CZK',
        });
    });

    it('loads a provider without traded fiat currencies', async () => {
        const provider = mockProvider({ tradedFiatCurrencies: undefined });
        jest.spyOn(tradeApi, 'getSellList').mockResolvedValue(
            mockSellList({ providers: [provider] }),
        );

        await expect(fetchTradingSellCatalog()).resolves.toEqual(
            expect.objectContaining({
                providerInfos: { provider1: provider },
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(['bitcoin']),
            }),
        );
    });

    it('loads a catalog without providers', async () => {
        jest.spyOn(tradeApi, 'getSellList').mockResolvedValue(mockSellList());

        await expect(fetchTradingSellCatalog()).resolves.toEqual(
            expect.objectContaining({
                providerInfos: {},
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(),
            }),
        );
    });

    it('rejects when the request fails', async () => {
        const error = new Error('offline');
        jest.spyOn(tradeApi, 'getSellList').mockRejectedValue(error);

        await expect(fetchTradingSellCatalog()).rejects.toBe(error);
    });

    it('rejects an error body without a provider list', async () => {
        jest.spyOn(tradeApi, 'getSellList').mockResolvedValue({
            error: 'Server error',
        } as unknown as SellListResponse);

        await expect(fetchTradingSellCatalog()).rejects.toThrow(
            'Sell catalog has no provider list',
        );
    });
});

describe('hasTradingSellProviders', () => {
    it('is true once the sell catalog lists a provider', () => {
        expect(hasTradingSellProviders(mockSellCatalog())).toBe(true);
    });

    it('is false for a catalog without providers or no catalog', () => {
        expect(hasTradingSellProviders(mockSellCatalog([]))).toBe(false);
        expect(hasTradingSellProviders(undefined)).toBe(false);
    });
});

describe('getCachedTradingSellProvider', () => {
    it('reads the provider from the cached sell catalog', () => {
        const provider = mockProvider();
        const queryClient = mockTradingQueryClient();
        queryClient.setQueryData(
            getTradingSellCatalogQueryOptions().queryKey,
            mockSellCatalog([provider]),
        );

        expect(getCachedTradingSellProvider(queryClient, 'provider1')).toBe(provider);
        expect(getCachedTradingSellProvider(queryClient, 'unknown')).toBeUndefined();
        expect(getCachedTradingSellProvider(queryClient, undefined)).toBeUndefined();
    });

    it('is undefined before the sell catalog loads', () => {
        expect(getCachedTradingSellProvider(mockTradingQueryClient(), 'provider1')).toBeUndefined();
    });
});
