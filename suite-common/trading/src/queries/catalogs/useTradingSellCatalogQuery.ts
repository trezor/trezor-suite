import { type CryptoId, type FiatCurrencyCode, type SellProviderInfo } from 'invity-api';

import { type QueryClient } from '@suite-common/react-query';

import { createCatalogQuery } from './createCatalogQuery';
import { tradeApi } from '../../tradeApi';
import { type TradingCountryCode } from '../../types';
import { toTradingCountryCode } from '../../utils/countryUtils';

/**
 * The sell catalog in the shape that its readers use, with lookups in place of the lists of the response.
 */
export type TradingSellCatalog = {
    providerInfos: Record<string, SellProviderInfo>;
    supportedFiatCurrencies: Set<FiatCurrencyCode>;
    supportedCryptoCurrencies: Set<CryptoId>;
    country: TradingCountryCode;
    countrySubdivision?: string;
    suggestedFiatCurrency?: string;
};

export const fetchTradingSellCatalog = async (): Promise<TradingSellCatalog> => {
    const sellList = await tradeApi.getSellList();

    // The trade API answers some failures with an error body instead of a failed status.
    if (!Array.isArray(sellList?.providers)) {
        throw new Error('Sell catalog has no provider list');
    }

    const providerInfos: Record<string, SellProviderInfo> = {};
    const supportedFiatCurrencies = new Set<FiatCurrencyCode>();
    const supportedCryptoCurrencies = new Set<CryptoId>();

    sellList.providers.forEach(provider => {
        providerInfos[provider.name] = provider;
        provider.tradedFiatCurrencies?.forEach(currency =>
            supportedFiatCurrencies.add(currency.toLowerCase() as FiatCurrencyCode),
        );
        provider.tradedCoins.forEach(cryptoId => supportedCryptoCurrencies.add(cryptoId));
    });

    return {
        providerInfos,
        supportedFiatCurrencies,
        supportedCryptoCurrencies,
        country: toTradingCountryCode(sellList.country),
        countrySubdivision: sellList.subdivision,
        suggestedFiatCurrency: sellList.suggestedFiatCurrency,
    };
};

export const {
    getQueryOptions: getTradingSellCatalogQueryOptions,
    getCachedCatalog: getCachedTradingSellCatalog,
    useCatalogQuery: useTradingSellCatalogQuery,
} = createCatalogQuery('sell', fetchTradingSellCatalog);

export const getCachedTradingSellProvider = (queryClient: QueryClient, name: string | undefined) =>
    name ? getCachedTradingSellCatalog(queryClient)?.providerInfos[name] : undefined;

/**
 * Whether the sell catalog lists any provider.
 */
export const hasTradingSellProviders = (sellCatalog: TradingSellCatalog | undefined) =>
    !!sellCatalog && Object.keys(sellCatalog.providerInfos).length > 0;

const getProviderInfos = (sellCatalog: TradingSellCatalog) => sellCatalog.providerInfos;

export const useTradingSellProviders = () =>
    useTradingSellCatalogQuery({ select: getProviderInfos }).data;

const getSupportedCryptoCurrencies = (sellCatalog: TradingSellCatalog) =>
    sellCatalog.supportedCryptoCurrencies;

/**
 * The crypto ids that the sell catalog lists, before the coin info filters them.
 * A section that may not sell passes `enabled`, so that it does not load the sell catalog.
 */
type UseTradingSellCatalogCryptoIdsParams = {
    enabled?: boolean;
};

export const useTradingSellCatalogCryptoIds = ({
    enabled = true,
}: UseTradingSellCatalogCryptoIdsParams = {}) =>
    useTradingSellCatalogQuery({ select: getSupportedCryptoCurrencies, enabled }).data;
