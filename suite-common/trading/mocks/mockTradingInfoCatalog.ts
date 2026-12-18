import { type Coins, type Platforms } from 'invity-api';

import { type TradingInfoCatalog } from '../src/queries/catalogs/useTradingInfoCatalogQuery';

export const mockTradingInfoCatalog = (
    infoCatalog: Partial<TradingInfoCatalog> = {},
): TradingInfoCatalog => ({
    coins: {} satisfies Coins,
    platforms: {} satisfies Platforms,
    config: {},
    ...infoCatalog,
});
