import { type BuyListResponse, type BuyProviderInfo, type FiatCurrencyCode } from 'invity-api';

import { type QueryClient } from '@suite-common/react-query';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { createCatalogQuery } from './createCatalogQuery';
import { type ProviderCatalog, getProviderCatalog } from './getProviderCatalog';
import { tradeApi } from '../../tradeApi';
import { type TradingFiatCurrenciesProps } from '../../types';
import { getCryptoId } from '../../utils';
import { toTradingCountryCode } from '../../utils/countryUtils';

/**
 * The buy catalog in the shape that its readers use, with lookups in place of the lists of the response.
 */
export type TradingBuyCatalog = ProviderCatalog<BuyProviderInfo> & {
    buyInfo: Omit<BuyListResponse, 'defaultAmountsOfFiatCurrencies'> & {
        defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps;
    };
};

export const fetchTradingBuyCatalog = async (): Promise<TradingBuyCatalog> => {
    const buyList = await tradeApi.getBuyList();

    // The trade API answers some failures with an error body instead of a failed status.
    if (!buyList?.providers) {
        throw new Error('Buy catalog has no provider list');
    }

    const defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps = new Map();
    Object.entries(buyList.defaultAmountsOfFiatCurrencies ?? {}).forEach(([currency, amount]) =>
        defaultAmountsOfFiatCurrencies.set(currency as FiatCurrencyCode, amount.toString()),
    );

    return {
        buyInfo: {
            ...buyList,
            country: toTradingCountryCode(buyList.country),
            defaultAmountsOfFiatCurrencies,
        },
        ...getProviderCatalog(buyList.providers, provider => provider.tradedFiatCurrencies),
    };
};

export const {
    getQueryOptions: getTradingBuyCatalogQueryOptions,
    getCachedCatalog: getCachedTradingBuyCatalog,
    useCatalogQuery: useTradingBuyCatalogQuery,
} = createCatalogQuery('buy', fetchTradingBuyCatalog);

export const getCachedTradingBuyProvider = (queryClient: QueryClient, name: string | undefined) =>
    name ? getCachedTradingBuyCatalog(queryClient)?.providerInfos[name] : undefined;

/**
 * Whether the buy catalog lists any provider.
 */
export const hasTradingBuyProviders = (buyCatalog: TradingBuyCatalog | undefined) =>
    !!buyCatalog?.buyInfo.providers.length;

export const useHasTradingBuyProviders = () =>
    useTradingBuyCatalogQuery({ select: hasTradingBuyProviders }).data ?? false;

type UseIsTradingBuyAvailableForNetworkSymbolOptions = {
    enabled: boolean;
};

export const useIsTradingBuyAvailableForNetworkSymbol = (
    networkSymbol: NetworkSymbol,
    { enabled }: UseIsTradingBuyAvailableForNetworkSymbolOptions,
) =>
    useTradingBuyCatalogQuery({
        enabled,
        // A boolean per network, so that a refetched catalog re-renders only the rows it changes.
        select: buyCatalog =>
            !hasTradingBuyProviders(buyCatalog) ||
            buyCatalog.supportedCryptoCurrencies.has(getCryptoId(networkSymbol)),
    }).data ?? true;

const getSupportedCryptoCurrencies = (buyCatalog: TradingBuyCatalog) =>
    buyCatalog.supportedCryptoCurrencies;

/**
 * The crypto ids that the buy catalog lists, before the coin info filters them.
 */
export const useTradingBuyCatalogCryptoIds = () =>
    useTradingBuyCatalogQuery({ select: getSupportedCryptoCurrencies }).data;
