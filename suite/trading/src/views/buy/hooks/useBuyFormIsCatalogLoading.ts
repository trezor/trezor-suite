import { useIsTradingSectionCatalogLoading } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { useBuyFormSelector } from './useBuyFormSelector';

export const useBuyFormIsCatalogLoading = () => {
    const isCatalogLoading = useIsTradingSectionCatalogLoading('buy');
    const isDiscoveryRunning = useBuyFormSelector(selectHasRunningDiscovery);

    return isCatalogLoading || isDiscoveryRunning;
};
