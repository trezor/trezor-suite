import { TRADING_SECTION_CATALOGS, useTradingCatalogStatus } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { useBuyFormValue } from './useBuyFormValue';

export const useBuyFormIsCatalogLoading = () => {
    const { isLoading } = useTradingCatalogStatus(TRADING_SECTION_CATALOGS.buy);
    const isDiscoveryRunning = useBuyFormValue(selectHasRunningDiscovery);

    return isLoading || isDiscoveryRunning;
};
