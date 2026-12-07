import {
    type BuyListResponse,
    type BuyProviderInfo,
    type CryptoId,
    type FiatCurrencyCode,
} from 'invity-api';

import { type QueryClient, type UseQueryOptions, useQuery } from '@suite-common/react-query';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    type TradingCatalogQueryKey,
    getTradingCatalogQueryOptions,
} from './tradingCatalogQueryOptions';
import { tradeApi } from '../../tradeApi';
import { type TradingFiatCurrenciesProps } from '../../types';
import { getCryptoId } from '../../utils';
import { toTradingCountryCode } from '../../utils/countryUtils';

/**
 * The buy catalog in the shape that its readers use, with lookups in place of the lists of the response.
 */
export type TradingBuyCatalog = {
    buyInfo: Omit<BuyListResponse, 'defaultAmountsOfFiatCurrencies'> & {
        defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps;
    };
    providerInfos: Record<string, BuyProviderInfo>;
    supportedFiatCurrencies: Set<FiatCurrencyCode>;
    supportedCryptoCurrencies: Set<CryptoId>;
};

export const fetchTradingBuyCatalog = async (): Promise<TradingBuyCatalog> => {
    const buyList = await tradeApi.getBuyList();

    // The trade API answers some failures with an error body instead of a failed status.
    if (!buyList?.providers) {
        throw new Error('Buy catalog has no provider list');
    }

    const providerInfos: Record<string, BuyProviderInfo> = {};
    const supportedFiatCurrencies = new Set<FiatCurrencyCode>();
    const supportedCryptoCurrencies = new Set<CryptoId>();

    buyList.providers.forEach(provider => {
        providerInfos[provider.name] = provider;
        provider.tradedFiatCurrencies.forEach(currency =>
            supportedFiatCurrencies.add(currency.toLowerCase() as FiatCurrencyCode),
        );
        provider.tradedCoins.forEach(cryptoId => supportedCryptoCurrencies.add(cryptoId));
    });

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
        providerInfos,
        supportedFiatCurrencies,
        supportedCryptoCurrencies,
    };
};

export const getTradingBuyCatalogQueryOptions = () =>
    getTradingCatalogQueryOptions('buy', fetchTradingBuyCatalog);

/**
 * The buy catalog in the cache, for code outside React such as thunks.
 */
export const getCachedTradingBuyCatalog = (queryClient: QueryClient) =>
    queryClient.getQueryData(getTradingBuyCatalogQueryOptions().queryKey);

export const getCachedTradingBuyProvider = (queryClient: QueryClient, name: string | undefined) =>
    name ? getCachedTradingBuyCatalog(queryClient)?.providerInfos[name] : undefined;

export const useTradingBuyCatalogQuery = <TData = TradingBuyCatalog>(
    options?: Omit<
        UseQueryOptions<TradingBuyCatalog, Error, TData, TradingCatalogQueryKey>,
        'queryKey' | 'queryFn'
    >,
) =>
    useQuery({
        ...getTradingBuyCatalogQueryOptions(),
        ...options,
        // Restated, so that `useQuery` infers `TData` from it rather than from the query options.
        select: options?.select,
    });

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
