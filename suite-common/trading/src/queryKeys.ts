import { createQueryKeys } from '@suite-common/react-query';

import type { TradingCatalog } from './constants';

export const tradingQueryKeys = createQueryKeys('trading', {
    otcData: null,
    // Keyed by server, so switching the trade API server never serves another server's catalog.
    catalog: (serverUrl: string, catalog: TradingCatalog) => [serverUrl, catalog],
});
