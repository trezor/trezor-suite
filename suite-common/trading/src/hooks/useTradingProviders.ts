import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';

import {
    type TradingBuyCatalog,
    useTradingBuyCatalogCryptoIds,
    useTradingBuyCatalogQuery,
} from '../queries/catalogs/useTradingBuyCatalogQuery';
import {
    type TradingSellCatalog,
    useTradingSellCatalogCryptoIds,
    useTradingSellCatalogQuery,
} from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import {
    selectTradingBuySupportedCryptoIds,
    selectTradingProvidersByTradeType,
    selectTradingSellSupportedCryptoIds,
} from '../selectors/tradingSelectors';
import { type TradingType } from '../types';

const getProviderInfos = (catalog: TradingBuyCatalog | TradingSellCatalog) => catalog.providerInfos;

const getSupportedFiatCurrencies = (catalog: TradingBuyCatalog | TradingSellCatalog) =>
    catalog.supportedFiatCurrencies;

/**
 * The providers of a section's catalog: the buy and sell catalogs come from their queries, the exchange one from the store.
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
    const exchangeProviders = useSelector((state: TradingRootState) =>
        type === 'exchange' ? selectTradingProvidersByTradeType(state, type) : undefined,
    );

    switch (type) {
        case 'buy':
            return buyProviders;
        case 'sell':
            return sellProviders;
        default:
            return exchangeProviders;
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
        selectTradingBuySupportedCryptoIds(state, buyCatalogCryptoIds),
    );
};

/**
 * The crypto ids of the sell catalog that the coin info lists on a supported network.
 */
export const useTradingSellSupportedCryptoIds = () => {
    const sellCatalogCryptoIds = useTradingSellCatalogCryptoIds();

    return useSelector((state: TradingRootState & NetworksRootState) =>
        selectTradingSellSupportedCryptoIds(state, sellCatalogCryptoIds),
    );
};
