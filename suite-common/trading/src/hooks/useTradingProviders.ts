import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';

import {
    type TradingBuyCatalog,
    useTradingBuyCatalogCryptoIds,
    useTradingBuyCatalogQuery,
} from '../queries/catalogs/useTradingBuyCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import {
    selectTradingBuySupportedCryptoIds,
    selectTradingProvidersByTradeType,
    selectTradingSupportedFiatCurrenciesByTradeType,
} from '../selectors/tradingSelectors';
import { type TradingType } from '../types';

const getProviderInfos = (buyCatalog: TradingBuyCatalog) => buyCatalog.providerInfos;

const getSupportedFiatCurrencies = (buyCatalog: TradingBuyCatalog) =>
    buyCatalog.supportedFiatCurrencies;

/**
 * The providers of a section's catalog: the buy catalog comes from its query, the others from the store.
 */
export const useTradingProvidersByTradeType = (type: TradingType | undefined) => {
    const { data: buyProviders } = useTradingBuyCatalogQuery({
        select: getProviderInfos,
        enabled: type === 'buy',
    });
    const storeProviders = useSelector((state: TradingRootState) =>
        type && type !== 'buy' ? selectTradingProvidersByTradeType(state, type) : undefined,
    );

    return type === 'buy' ? buyProviders : storeProviders;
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
    const storeFiatCurrencies = useSelector((state: TradingRootState) =>
        type === 'buy' ? undefined : selectTradingSupportedFiatCurrenciesByTradeType(state, type),
    );

    return type === 'buy' ? buyFiatCurrencies : storeFiatCurrencies;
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
