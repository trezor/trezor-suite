import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';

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
import {
    type TradingSellCatalog,
    useTradingSellCatalogCryptoIds,
    useTradingSellCatalogQuery,
} from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import {
    selectGroupedExchangeQuotes,
    selectTradingCatalogSupportedCryptoIds,
} from '../selectors/tradingSelectors';
import { type TradingType } from '../types';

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
 * The crypto ids of the buy catalog that the coin info lists on a supported network.
 */
export const useTradingBuySupportedCryptoIds = () => {
    const buyCatalogCryptoIds = useTradingBuyCatalogCryptoIds();

    return useSelector((state: TradingRootState & NetworksRootState) =>
        selectTradingCatalogSupportedCryptoIds(state, buyCatalogCryptoIds),
    );
};

/**
 * The crypto ids of the sell catalog that the coin info lists on a supported network.
 */
export const useTradingSellSupportedCryptoIds = () => {
    const sellCatalogCryptoIds = useTradingSellCatalogCryptoIds();

    return useSelector((state: TradingRootState & NetworksRootState) =>
        selectTradingCatalogSupportedCryptoIds(state, sellCatalogCryptoIds),
    );
};

/**
 * The crypto ids that the exchange catalog lets the user send and the coin info lists on a supported network.
 */
export const useTradingExchangeSellSupportedCryptoIds = () => {
    const exchangeCatalogSellCryptoIds = useTradingExchangeCatalogSellCryptoIds();

    return useSelector((state: TradingRootState & NetworksRootState) =>
        selectTradingCatalogSupportedCryptoIds(state, exchangeCatalogSellCryptoIds),
    );
};

/**
 * The crypto ids that the exchange catalog lets the user receive and the coin info lists on a supported network.
 */
export const useTradingExchangeBuySupportedCryptoIds = () => {
    const exchangeCatalogBuyCryptoIds = useTradingExchangeCatalogBuyCryptoIds();

    return useSelector((state: TradingRootState & NetworksRootState) =>
        selectTradingCatalogSupportedCryptoIds(state, exchangeCatalogBuyCryptoIds),
    );
};

/**
 * The exchange quotes grouped by the rate type of their providers.
 */
export const useGroupedExchangeQuotes = () => {
    const exchangeProviders = useTradingExchangeProviders();

    return useSelector((state: TradingRootState) =>
        selectGroupedExchangeQuotes(state, exchangeProviders),
    );
};
