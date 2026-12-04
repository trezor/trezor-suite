import { type BuyProviderInfo, type CryptoId, type FiatCurrencyCode } from 'invity-api';

import {
    type UseQueryOptions,
    queryOptions,
    tradingQueryKeys,
    useQuery,
} from '@suite-common/react-query';

import { TRADE_API_RELOAD_DATA_AFTER_MS, TRADING_ANONYMOUS_ID } from '../../constants';
import { type BuyInfo } from '../../reducers/buyReducer';
import { regional } from '../../regional';
import { tradeApi } from '../../tradeApi';
import { toTradingCountryCode } from '../../utils/countryUtils';

export const getTradingBuyCatalogQueryKey = () => tradingQueryKeys.catalog('buy');

export const fetchTradingBuyCatalog = async (): Promise<BuyInfo> => {
    const buyInfo = await tradeApi.getBuyList();

    if (!buyInfo?.providers) {
        return {
            buyInfo: {
                country: regional.UNKNOWN_COUNTRY,
                providers: [],
                defaultAmountsOfFiatCurrencies: {} as Record<FiatCurrencyCode, number>,
            },
            providerInfos: {},
            supportedFiatCurrencies: [],
            supportedCryptoCurrencies: [],
        };
    }

    const providerInfos: { [name: string]: BuyProviderInfo } = {};

    buyInfo.providers.forEach(provider => (providerInfos[provider.name] = provider));

    const supportedFiatCurrencies: FiatCurrencyCode[] = [];
    const supportedCryptoCurrencies: CryptoId[] = [];
    buyInfo.providers.forEach(provider => {
        supportedFiatCurrencies.push(
            ...provider.tradedFiatCurrencies.map(
                currency => currency.toLowerCase() as FiatCurrencyCode,
            ),
        );
        supportedCryptoCurrencies.push(...provider.tradedCoins);
    });

    return {
        buyInfo: {
            ...buyInfo,
            country: toTradingCountryCode(buyInfo.country),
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
    });

export const useTradingBuyCatalogQuery = <TData = BuyInfo>(
    options?: Omit<
        UseQueryOptions<BuyInfo, Error, TData, ReturnType<typeof getTradingBuyCatalogQueryKey>>,
        'queryKey' | 'queryFn'
    >,
) =>
    useQuery({
        ...getTradingBuyCatalogQueryOptions(),
        ...options,
        select: options?.select,
    });
