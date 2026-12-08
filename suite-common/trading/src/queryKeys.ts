import { createQueryKeys } from '@suite-common/react-query';
import { getWeakRandomId } from '@trezor/utils';

import type { TradingCatalog } from './constants';
import { tradeApi } from './tradeApi';

const ANONYMOUS_ID = getWeakRandomId(20);

export const tradingQueryKeys = createQueryKeys('trading', {
    otcData: {
        queryFn: async () => {
            if (!tradeApi.getCurrentApiKey()) {
                tradeApi.createAnonymousApiKey(ANONYMOUS_ID);
            }

            return (await tradeApi.getOTCData()) ?? null;
        },
        staleTime: 1000 * 6,
    },
    // Keyed by server, so switching the trade API server never serves another server's catalog.
    catalog: (serverUrl: string, catalog: TradingCatalog) => [serverUrl, catalog],
});
