import { useTradingExchangeBuySupportedCryptoIds } from '@suite-common/trading';

import { useCatalogTradeableAssets } from '../general/useCatalogTradeableAssets';

export const useExchangeBuyTradeableAssets = () =>
    useCatalogTradeableAssets(useTradingExchangeBuySupportedCryptoIds());
