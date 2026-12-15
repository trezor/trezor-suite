import { useSelector } from 'react-redux';

import { useIsTradingSectionCatalogLoading } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

export const useBuyFormIsCatalogLoading = () => {
    const isCatalogLoading = useIsTradingSectionCatalogLoading('buy');
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    return isCatalogLoading || isDiscoveryRunning;
};
