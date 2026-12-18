import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectNetworkConfigs } from '@suite-common/networks';
import {
    getBuyFormAsset,
    selectBuyFormCryptoId,
    useTradingInfoCatalogQuery,
} from '@suite-common/trading';

export const useBuyFormAsset = () => {
    const cryptoId = useSelector(selectBuyFormCryptoId);
    const networkConfigs = useSelector(selectNetworkConfigs);
    const { data: infoCatalog } = useTradingInfoCatalogQuery();

    return useMemo(
        () => getBuyFormAsset(cryptoId, infoCatalog, networkConfigs),
        [cryptoId, infoCatalog, networkConfigs],
    );
};
