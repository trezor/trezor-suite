import { selectSelectedDeviceKey } from '@suite-common/device';
import { TRADING_SECTION_CATALOGS, useTradingCatalogStatus } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { useBuyFormSelector } from './useBuyFormSelector';

export const useBuyFormIsCatalogLoading = () => {
    const { isLoading } = useTradingCatalogStatus(TRADING_SECTION_CATALOGS.buy);
    const isDiscoveryRunning = useBuyFormSelector(state =>
        selectHasRunningDiscovery(state, selectSelectedDeviceKey(state)),
    );

    return isLoading || isDiscoveryRunning;
};
