import { type CryptoId, type ExchangeListResponse, type ExchangeProviderInfo } from 'invity-api';

import {
    type TradingExchangeCatalog,
    fetchTradingExchangeCatalog,
    getCachedTradingExchangeProvider,
    getCachedTradingExchangeProviders,
    getTradingExchangeCatalogQueryOptions,
    hasTradingExchangeProviders,
} from './useTradingExchangeCatalogQuery';
import { mockTradingQueryClient } from '../../../mocks';
import { tradeApi } from '../../tradeApi';

const mockProvider = (provider: Partial<ExchangeProviderInfo> = {}): ExchangeProviderInfo => ({
    name: 'provider1',
    companyName: 'Company 1',
    logo: 'logo1',
    isActive: true,
    isFixedRate: false,
    isDex: false,
    buyTickers: ['bitcoin'] as CryptoId[],
    sellTickers: ['bitcoin'] as CryptoId[],
    addressFormats: {},
    statusUrl: '',
    kycUrl: '',
    supportUrl: '',
    kycPolicyType: 'KYC-required',
    ...provider,
});

const mockExchangeCatalog = (providers = [mockProvider()]): TradingExchangeCatalog => ({
    providerInfos: Object.fromEntries(providers.map(provider => [provider.name, provider])),
    buyCryptoIds: new Set(),
    sellCryptoIds: new Set(),
});

describe('fetchTradingExchangeCatalog', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('stores the catalog with lookups in place of the list', async () => {
        const provider1 = mockProvider();
        const provider2 = mockProvider({
            name: 'provider2',
            buyTickers: ['bitcoin', 'ethereum'] as CryptoId[],
            sellTickers: ['litecoin'] as CryptoId[],
        });
        jest.spyOn(tradeApi, 'getExchangeList').mockResolvedValue([provider1, provider2]);

        await expect(fetchTradingExchangeCatalog()).resolves.toEqual({
            providerInfos: { provider1, provider2 },
            buyCryptoIds: new Set(['bitcoin', 'ethereum']),
            sellCryptoIds: new Set(['bitcoin', 'litecoin']),
        });
    });

    it('loads a provider without tickers', async () => {
        const provider = mockProvider({ buyTickers: undefined, sellTickers: undefined });
        jest.spyOn(tradeApi, 'getExchangeList').mockResolvedValue([provider]);

        await expect(fetchTradingExchangeCatalog()).resolves.toEqual({
            providerInfos: { provider1: provider },
            buyCryptoIds: new Set(),
            sellCryptoIds: new Set(),
        });
    });

    it('loads a catalog without providers', async () => {
        jest.spyOn(tradeApi, 'getExchangeList').mockResolvedValue([]);

        await expect(fetchTradingExchangeCatalog()).resolves.toEqual({
            providerInfos: {},
            buyCryptoIds: new Set(),
            sellCryptoIds: new Set(),
        });
    });

    it('rejects when the request fails', async () => {
        const error = new Error('offline');
        jest.spyOn(tradeApi, 'getExchangeList').mockRejectedValue(error);

        await expect(fetchTradingExchangeCatalog()).rejects.toBe(error);
    });

    it('rejects an error body without a provider list', async () => {
        jest.spyOn(tradeApi, 'getExchangeList').mockResolvedValue({
            error: 'Server error',
        } as unknown as ExchangeListResponse);

        await expect(fetchTradingExchangeCatalog()).rejects.toThrow(
            'Exchange catalog has no provider list',
        );
    });
});

describe('hasTradingExchangeProviders', () => {
    it('is true once the exchange catalog lists a provider', () => {
        expect(hasTradingExchangeProviders(mockExchangeCatalog())).toBe(true);
    });

    it('is false for a catalog without providers or no catalog', () => {
        expect(hasTradingExchangeProviders(mockExchangeCatalog([]))).toBe(false);
        expect(hasTradingExchangeProviders(undefined)).toBe(false);
    });
});

describe('getCachedTradingExchangeProvider', () => {
    it('reads the provider from the cached exchange catalog', () => {
        const provider = mockProvider();
        const queryClient = mockTradingQueryClient();
        queryClient.setQueryData(
            getTradingExchangeCatalogQueryOptions().queryKey,
            mockExchangeCatalog([provider]),
        );

        expect(getCachedTradingExchangeProviders(queryClient)).toEqual({ provider1: provider });
        expect(getCachedTradingExchangeProvider(queryClient, 'provider1')).toBe(provider);
        expect(getCachedTradingExchangeProvider(queryClient, 'unknown')).toBeUndefined();
        expect(getCachedTradingExchangeProvider(queryClient, undefined)).toBeUndefined();
    });

    it('is undefined before the exchange catalog loads', () => {
        const queryClient = mockTradingQueryClient();

        expect(getCachedTradingExchangeProviders(queryClient)).toBeUndefined();
        expect(getCachedTradingExchangeProvider(queryClient, 'provider1')).toBeUndefined();
    });
});
