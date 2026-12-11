import { type CryptoId, type ExchangeProviderInfo } from 'invity-api';

import { type QueryClient, type UseQueryOptions, useQuery } from '@suite-common/react-query';

import {
    type TradingCatalogQueryKey,
    getTradingCatalogQueryOptions,
} from './tradingCatalogQueryOptions';
import { tradeApi } from '../../tradeApi';

export type TradingExchangeCatalog = {
    providerInfos: Record<string, ExchangeProviderInfo>;
    buyCryptoIds: Set<CryptoId>;
    sellCryptoIds: Set<CryptoId>;
};

export const fetchTradingExchangeCatalog = async (): Promise<TradingExchangeCatalog> => {
    const exchangeList = await tradeApi.getExchangeList();

    if (!Array.isArray(exchangeList)) {
        throw new Error('Exchange catalog has no provider list');
    }

    const providerInfos: Record<string, ExchangeProviderInfo> = {};
    const buyCryptoIds = new Set<CryptoId>();
    const sellCryptoIds = new Set<CryptoId>();

    exchangeList.forEach(provider => {
        providerInfos[provider.name] = provider;
        provider.buyTickers?.forEach(cryptoId => buyCryptoIds.add(cryptoId));
        provider.sellTickers?.forEach(cryptoId => sellCryptoIds.add(cryptoId));
    });

    return { providerInfos, buyCryptoIds, sellCryptoIds };
};

export const getTradingExchangeCatalogQueryOptions = () =>
    getTradingCatalogQueryOptions('exchange', fetchTradingExchangeCatalog);

export const getCachedTradingExchangeCatalog = (queryClient: QueryClient) =>
    queryClient.getQueryData(getTradingExchangeCatalogQueryOptions().queryKey);

export const getCachedTradingExchangeProviders = (queryClient: QueryClient) =>
    getCachedTradingExchangeCatalog(queryClient)?.providerInfos;

export const getCachedTradingExchangeProvider = (
    queryClient: QueryClient,
    name: string | undefined,
) => (name ? getCachedTradingExchangeProviders(queryClient)?.[name] : undefined);

export const useTradingExchangeCatalogQuery = <TData = TradingExchangeCatalog>(
    options?: Omit<
        UseQueryOptions<TradingExchangeCatalog, Error, TData, TradingCatalogQueryKey>,
        'queryKey' | 'queryFn'
    >,
) =>
    useQuery({
        ...getTradingExchangeCatalogQueryOptions(),
        ...options,
        select: options?.select,
    });

export const hasTradingExchangeProviders = (exchangeCatalog: TradingExchangeCatalog | undefined) =>
    !!exchangeCatalog && Object.keys(exchangeCatalog.providerInfos).length > 0;

const getProviderInfos = (exchangeCatalog: TradingExchangeCatalog) => exchangeCatalog.providerInfos;

type UseTradingExchangeCatalogParams = {
    enabled?: boolean;
};

export const useTradingExchangeProviders = ({
    enabled = true,
}: UseTradingExchangeCatalogParams = {}) =>
    useTradingExchangeCatalogQuery({ select: getProviderInfos, enabled }).data;

export const useTradingExchangeProvider = (name: string | undefined) => {
    const exchangeProviders = useTradingExchangeProviders();

    return name ? exchangeProviders?.[name] : undefined;
};

const getBuyCryptoIds = (exchangeCatalog: TradingExchangeCatalog) => exchangeCatalog.buyCryptoIds;

const getSellCryptoIds = (exchangeCatalog: TradingExchangeCatalog) => exchangeCatalog.sellCryptoIds;

export const useTradingExchangeCatalogBuyCryptoIds = () =>
    useTradingExchangeCatalogQuery({ select: getBuyCryptoIds }).data;

export const useTradingExchangeCatalogSellCryptoIds = ({
    enabled = true,
}: UseTradingExchangeCatalogParams = {}) =>
    useTradingExchangeCatalogQuery({ select: getSellCryptoIds, enabled }).data;
