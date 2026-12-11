import { useSelector } from 'react-redux';

import {
    type TradingType,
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

    return useSelector((state: CombinedSelectorsRootState) =>
        selectAccountsWithTokensToSellSectionList(
            state,
            isSell ? sellCatalogCryptoIds : exchangeCatalogSellCryptoIds,
        ),
    );
};
