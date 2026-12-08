import {
    type BuyListResponse,
    type BuyProviderInfo,
    type CryptoId,
    type FiatCurrencyCode,
} from 'invity-api';

import {
    type QueryClient,
    type UseQueryOptions,
    queryOptions,
    tradingQueryKeys,
    useQuery,
} from '@suite-common/react-query';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TRADE_API_RELOAD_DATA_AFTER_MS, TRADING_ANONYMOUS_ID } from '../../constants';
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

const getTradingBuyCatalogQueryKey = () => tradingQueryKeys.catalog('buy');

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
    queryOptions({
        queryKey: getTradingBuyCatalogQueryKey(),
        queryFn: () => {
            if (!tradeApi.getCurrentApiKey()) {
                tradeApi.createAnonymousApiKey(TRADING_ANONYMOUS_ID);
            }

            return fetchTradingBuyCatalog();
        },
        staleTime: TRADE_API_RELOAD_DATA_AFTER_MS,
        gcTime: Infinity,
        // The catalog holds sets and maps, which structural sharing cannot compare.
        structuralSharing: false,
    });

/**
 * The buy catalog in the cache, for code outside React such as thunks.
 */
const getCachedTradingBuyCatalog = (queryClient: QueryClient) =>
    queryClient.getQueryData(getTradingBuyCatalogQueryOptions().queryKey);

export const getCachedTradingBuyProvider = (queryClient: QueryClient, name: string | undefined) =>
    name ? getCachedTradingBuyCatalog(queryClient)?.providerInfos[name] : undefined;

export const useTradingBuyCatalogQuery = <TData = TradingBuyCatalog>(
    options?: Omit<
        UseQueryOptions<
            TradingBuyCatalog,
            Error,
            TData,
            ReturnType<typeof getTradingBuyCatalogQueryKey>
        >,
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

/**
 * The Buy buttons outside the trading section read the buy catalog alone,
 * because the multi-megabyte coin info would only confirm that it lists the network's coin too.
 * Buying stays available until the buy catalog lists its providers.
 */
export const useIsTradingBuyAvailableForNetworkSymbol = (networkSymbol: NetworkSymbol) =>
    useTradingBuyCatalogQuery({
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
