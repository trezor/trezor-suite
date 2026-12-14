import { useMemo } from 'react';

import { selectNetworkConfigs } from '@suite-common/networks';
import {
    getBuyFormAsset,
    selectBuyFormCryptoId,
    useTradingInfoCatalogQuery,
} from '@suite-common/trading';

import { useBuyFormSelector } from './useBuyFormSelector';

export const useBuyFormAsset = () => {
    const cryptoId = useBuyFormSelector(selectBuyFormCryptoId);
    const networkConfigs = useBuyFormSelector(selectNetworkConfigs);
    const { data: infoCatalog } = useTradingInfoCatalogQuery();

    return useMemo(
        () => getBuyFormAsset(cryptoId, infoCatalog, networkConfigs),
        [cryptoId, infoCatalog, networkConfigs],
    );
};
