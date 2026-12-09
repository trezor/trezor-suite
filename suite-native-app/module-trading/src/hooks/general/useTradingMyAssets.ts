import { useSelector } from 'react-redux';

import {
    type TradingType,
    useTradingCatalogSupportedCryptoIds,
    useTradingExchangeCatalogSellCryptoIds,
    useTradingSellCatalogCryptoIds,
} from '@suite-common/trading';
import {
    type CombinedSelectorsRootState,
    selectAccountsWithTokensToSellSectionList,
} from '@suite-native/trading-state';

export const useTradingMyAssets = (tradingType: Exclude<TradingType, 'buy'>) => {
    const isSell = tradingType === 'sell';
    const sellCatalogCryptoIds = useTradingSellCatalogCryptoIds({ enabled: isSell });
    const exchangeCatalogSellCryptoIds = useTradingExchangeCatalogSellCryptoIds({
        enabled: !isSell,
    });
    const sellSupportedCryptoIds = useTradingCatalogSupportedCryptoIds(
        isSell ? sellCatalogCryptoIds : exchangeCatalogSellCryptoIds,
    );

    return useSelector((state: CombinedSelectorsRootState) =>
        selectAccountsWithTokensToSellSectionList(state, sellSupportedCryptoIds),
    );
};
