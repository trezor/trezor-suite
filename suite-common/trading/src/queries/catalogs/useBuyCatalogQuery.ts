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
export type BuyCatalog = ProviderCatalog<BuyProviderInfo> & {
    buyInfo: Omit<BuyListResponse, 'defaultAmountsOfFiatCurrencies'> & {
        defaultAmountsOfFiatCurrencies: TradingFiatCurrenciesProps;
    };
};

export const fetchBuyCatalog = async (): Promise<BuyCatalog> => {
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
    getQueryOptions: getBuyCatalogQueryOptions,
    getCachedCatalog: getCachedBuyCatalog,
    ensureCatalog: ensureBuyCatalog,
    useCatalogQuery: useBuyCatalogQuery,
} = createCatalogQuery('buy', fetchBuyCatalog);

export const getCachedBuyProvider = (queryClient: QueryClient, name: string | undefined) =>
    name ? getCachedBuyCatalog(queryClient)?.providerInfos[name] : undefined;

const getProviderInfos = (catalog: BuyCatalog) => catalog.providerInfos;

export const useBuyProviders = () => useBuyCatalogQuery({ select: getProviderInfos }).data;

const getSupportedFiatCurrencies = (catalog: BuyCatalog) => catalog.supportedFiatCurrencies;

export const useBuySupportedFiatCurrencies = () =>
    useBuyCatalogQuery({ select: getSupportedFiatCurrencies }).data;

/**
 * Whether the buy catalog lists any provider.
 */
export const hasBuyProviders = (buyCatalog: BuyCatalog | undefined) =>
    !!buyCatalog?.buyInfo.providers.length;

export const useHasBuyProviders = () =>
    useBuyCatalogQuery({ select: hasBuyProviders }).data ?? false;

type UseIsBuyAvailableForNetworkSymbolOptions = {
    enabled: boolean;
};

export const useIsBuyAvailableForNetworkSymbol = (
    networkSymbol: NetworkSymbol,
    { enabled }: UseIsBuyAvailableForNetworkSymbolOptions,
) =>
    useBuyCatalogQuery({
        enabled,
        // A boolean per network, so that a refetched catalog re-renders only the rows it changes.
        select: buyCatalog =>
            !hasBuyProviders(buyCatalog) ||
            buyCatalog.supportedCryptoCurrencies.has(getCryptoId(networkSymbol)),
    }).data ?? true;

const getSupportedCryptoCurrencies = (buyCatalog: BuyCatalog) =>
    buyCatalog.supportedCryptoCurrencies;

/**
 * The crypto ids that the buy catalog lists, before the coin info filters them.
 */
export const useBuyCatalogCryptoIds = () =>
    useBuyCatalogQuery({ select: getSupportedCryptoCurrencies }).data;
