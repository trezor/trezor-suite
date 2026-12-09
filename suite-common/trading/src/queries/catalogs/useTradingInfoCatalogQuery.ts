import { type Coins, type CryptoId, type Platforms } from 'invity-api';

import { type QueryClient, type UseQueryOptions, useQuery } from '@suite-common/react-query';

import {
    type TradingCatalogQueryKey,
    getTradingCatalogQueryOptions,
} from './tradingCatalogQueryOptions';
import { tradeApi } from '../../tradeApi';
import { type TradingInfoConfig } from '../../types';
import {
    getTradingCoinInfoByCryptoId,
    getTradingCoinSymbolByCryptoId,
    getTradingSymbolAndContractAddressByCryptoId,
} from '../../utils/infoUtils';

export type TradingInfoCatalog = {
    coins: Coins;
    platforms: Platforms;
    config: TradingInfoConfig;
};

export const fetchTradingInfoCatalog = async (): Promise<TradingInfoCatalog> => {
    const response = await tradeApi.getInfo();

    if (!response?.coins || !response.platforms) {
        throw new Error('Info catalog has no coins');
    }

    return { coins: response.coins, platforms: response.platforms, config: response.config };
};

export const getTradingInfoCatalogQueryOptions = () =>
    getTradingCatalogQueryOptions('info', fetchTradingInfoCatalog);

export const getCachedTradingInfoCatalog = (queryClient: QueryClient) =>
    queryClient.getQueryData(getTradingInfoCatalogQueryOptions().queryKey);

export const getCachedTradingCoinInfo = (
    queryClient: QueryClient,
    cryptoId: CryptoId | undefined,
) => {
    const coins = getCachedTradingInfoCatalog(queryClient)?.coins;

    return coins && cryptoId ? getTradingCoinInfoByCryptoId(coins, cryptoId) : undefined;
};

export const getCachedTradingCoinSymbol = (
    queryClient: QueryClient,
    cryptoId: CryptoId | undefined,
) => {
    const coins = getCachedTradingInfoCatalog(queryClient)?.coins;

    return coins && cryptoId ? getTradingCoinSymbolByCryptoId(coins, cryptoId) : undefined;
};

export const getCachedTradingSymbolAndContractAddress = (
    queryClient: QueryClient,
    cryptoId: CryptoId | undefined,
) =>
    getTradingSymbolAndContractAddressByCryptoId(
        getCachedTradingInfoCatalog(queryClient)?.coins,
        cryptoId,
    );

export const getTradingBtcSwapComposeTemplate = (infoCatalog: TradingInfoCatalog) =>
    infoCatalog.config.btcSwapComposeTemplate;

export const getCachedTradingBtcSwapComposeTemplate = (queryClient: QueryClient) => {
    const infoCatalog = getCachedTradingInfoCatalog(queryClient);

    return infoCatalog ? getTradingBtcSwapComposeTemplate(infoCatalog) : undefined;
};

export const useTradingInfoCatalogQuery = <TData = TradingInfoCatalog>(
    options?: Omit<
        UseQueryOptions<TradingInfoCatalog, Error, TData, TradingCatalogQueryKey>,
        'queryKey' | 'queryFn'
    >,
) =>
    useQuery({
        ...getTradingInfoCatalogQueryOptions(),
        ...options,
        select: options?.select,
    });

const getCoins = (infoCatalog: TradingInfoCatalog) => infoCatalog.coins;

type UseTradingInfoCatalogParams = {
    enabled?: boolean;
};

export const useTradingCoins = ({ enabled = true }: UseTradingInfoCatalogParams = {}) =>
    useTradingInfoCatalogQuery({ select: getCoins, enabled }).data;

export const useTradingCoinInfo = (
    cryptoId: CryptoId | undefined,
    { enabled = true }: UseTradingInfoCatalogParams = {},
) =>
    useTradingInfoCatalogQuery({
        select: infoCatalog =>
            cryptoId ? getTradingCoinInfoByCryptoId(infoCatalog.coins, cryptoId) : undefined,
        enabled,
    }).data;

export const useTradingCoinSymbol = (cryptoId: CryptoId | undefined) =>
    useTradingInfoCatalogQuery({
        select: infoCatalog =>
            cryptoId ? getTradingCoinSymbolByCryptoId(infoCatalog.coins, cryptoId) : undefined,
    }).data;
