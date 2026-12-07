import { useSelector } from 'react-redux';

import { type TradingType, useTradingSellCatalogCryptoIds } from '@suite-common/trading';
import {
    type CombinedSelectorsRootState,
    selectAccountsWithTokensToSellSectionListByTradingType,
} from '@suite-native/trading-state';

export const useTradingMyAssets = (tradingType: Exclude<TradingType, 'buy'>) => {
    // Only the sell section sends what the sell catalog lists.
    const isSell = tradingType === 'sell';
    const sellCatalogCryptoIds = useTradingSellCatalogCryptoIds({ enabled: isSell });

    return useSelector((state: CombinedSelectorsRootState) =>
        selectAccountsWithTokensToSellSectionListByTradingType(
            state,
            tradingType,
            isSell ? sellCatalogCryptoIds : undefined,
        ),
    );
};
