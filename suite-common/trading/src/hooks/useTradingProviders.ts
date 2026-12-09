import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { selectSupportedNetworkSymbols } from '@suite-common/networks';

import {
    type TradingBuyCatalog,
    useTradingBuyCatalogCryptoIds,
    useTradingBuyCatalogQuery,
} from '../queries/catalogs/useTradingBuyCatalogQuery';
import {
    type TradingExchangeCatalog,
    useTradingExchangeCatalogBuyCryptoIds,
    useTradingExchangeCatalogQuery,
    useTradingExchangeCatalogSellCryptoIds,
    useTradingExchangeProviders,
} from '../queries/catalogs/useTradingExchangeCatalogQuery';
import { useTradingInfoCatalogQuery } from '../queries/catalogs/useTradingInfoCatalogQuery';
import {
    type TradingSellCatalog,
    useTradingSellCatalogCryptoIds,
    useTradingSellCatalogQuery,
} from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import { selectGroupedExchangeQuotes } from '../selectors/tradingSelectors';
import { type TradingType } from '../types';
import { getTradingCatalogSupportedCryptoIds } from '../utils/infoUtils';

const getProviderInfos = (
    catalog: TradingBuyCatalog | TradingSellCatalog | TradingExchangeCatalog,
) => catalog.providerInfos;

const getSupportedFiatCurrencies = (catalog: TradingBuyCatalog | TradingSellCatalog) =>
    catalog.supportedFiatCurrencies;

/**
 * The providers of a section's catalog, from its query.
 */
export const useTradingProvidersByTradeType = (type: TradingType | undefined) => {
    const { data: buyProviders } = useTradingBuyCatalogQuery({
        select: getProviderInfos,
        enabled: type === 'buy',
    });
    const { data: sellProviders } = useTradingSellCatalogQuery({
        select: getProviderInfos,
        enabled: type === 'sell',
    });
    const { data: exchangeProviders } = useTradingExchangeCatalogQuery({
        select: getProviderInfos,
        enabled: type === 'exchange',
    });

    switch (type) {
        case 'buy':
            return buyProviders;
        case 'sell':
            return sellProviders;
        case 'exchange':
            return exchangeProviders;
        default:
            return undefined;
    }
};

export const useTradingProviderByNameAndTradeType = (
    name: string | undefined,
    type: TradingType | undefined,
) => {
    const providers = useTradingProvidersByTradeType(type);

    return name ? providers?.[name] : undefined;
};

export const useTradingProviderCompanyName = (
    name: string | undefined,
    type: TradingType | undefined,
) => useTradingProviderByNameAndTradeType(name, type)?.companyName ?? name;

export const useTradingSupportedFiatCurrenciesByTradeType = (type: TradingType) => {
    const { data: buyFiatCurrencies } = useTradingBuyCatalogQuery({
        select: getSupportedFiatCurrencies,
        enabled: type === 'buy',
    });
    const { data: sellFiatCurrencies } = useTradingSellCatalogQuery({
        select: getSupportedFiatCurrencies,
        enabled: type === 'sell',
    });

    switch (type) {
        case 'buy':
            return buyFiatCurrencies;
        case 'sell':
            return sellFiatCurrencies;
        default:
            return undefined;
    }
};

/**
 * The crypto ids of a trading catalog that the coin info lists on a supported network.
 */
export const useTradingCatalogSupportedCryptoIds = (
    catalogCryptoIds: Iterable<CryptoId> | undefined,
) => {
    const { data: infoCatalog } = useTradingInfoCatalogQuery();
    const supportedNetworkSymbols = useSelector(selectSupportedNetworkSymbols);

    return getTradingCatalogSupportedCryptoIds({
        catalogCryptoIds,
        coins: infoCatalog?.coins,
        platforms: infoCatalog?.platforms,
        supportedNetworkSymbols,
    });
};

/**
 * The crypto ids of the buy catalog that the coin info lists on a supported network.
 */
export const useTradingBuySupportedCryptoIds = () =>
    useTradingCatalogSupportedCryptoIds(useTradingBuyCatalogCryptoIds());

/**
 * The crypto ids of the sell catalog that the coin info lists on a supported network.
 */
export const useTradingSellSupportedCryptoIds = () =>
    useTradingCatalogSupportedCryptoIds(useTradingSellCatalogCryptoIds());

/**
 * The crypto ids that the exchange catalog lets the user send and the coin info lists on a supported network.
 */
export const useTradingExchangeSellSupportedCryptoIds = () =>
    useTradingCatalogSupportedCryptoIds(useTradingExchangeCatalogSellCryptoIds());

/**
 * The crypto ids that the exchange catalog lets the user receive and the coin info lists on a supported network.
 */
export const useTradingExchangeBuySupportedCryptoIds = () =>
    useTradingCatalogSupportedCryptoIds(useTradingExchangeCatalogBuyCryptoIds());

/**
 * The exchange quotes grouped by the rate type of their providers.
 */
export const useGroupedExchangeQuotes = () => {
    const exchangeProviders = useTradingExchangeProviders();

    return useSelector((state: TradingRootState) =>
        selectGroupedExchangeQuotes(state, exchangeProviders),
    );
};
