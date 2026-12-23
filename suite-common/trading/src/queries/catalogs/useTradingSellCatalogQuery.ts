import { type SellProviderInfo } from 'invity-api';

import { type QueryClient } from '@suite-common/react-query';

import { createCatalogQuery } from './createCatalogQuery';
import { type ProviderCatalog, getProviderCatalog } from './getProviderCatalog';
import { tradeApi } from '../../tradeApi';
import { type TradingCountryCode } from '../../types';
import { toTradingCountryCode } from '../../utils/countryUtils';

/**
 * The sell catalog in the shape that its readers use, with lookups in place of the lists of the response.
 */
export type TradingSellCatalog = ProviderCatalog<SellProviderInfo> & {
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

    return {
        ...getProviderCatalog(sellList.providers, provider => provider.tradedFiatCurrencies ?? []),
        country: toTradingCountryCode(sellList.country),
        countrySubdivision: sellList.subdivision,
        suggestedFiatCurrency: sellList.suggestedFiatCurrency,
    };
};

export const {
    getQueryOptions: getTradingSellCatalogQueryOptions,
    getCachedCatalog: getCachedTradingSellCatalog,
    ensureCatalog: ensureTradingSellCatalog,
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

const getSupportedFiatCurrencies = (sellCatalog: TradingSellCatalog) =>
    sellCatalog.supportedFiatCurrencies;

export const useTradingSellSupportedFiatCurrencies = () =>
    useTradingSellCatalogQuery({ select: getSupportedFiatCurrencies }).data;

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
