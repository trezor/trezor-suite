import { useMemo } from 'react';

import { selectTradingBuySupportedCryptoIds, useTradingAssets } from '@suite-common/trading';

import { useBuyFormSelector } from '../../hooks/useBuyFormSelector';

export const useBuyAssetOptions = () => {
    const supportedCryptoIds = useBuyFormSelector(selectTradingBuySupportedCryptoIds);
    const { buildAssetOptions } = useTradingAssets();

    return useMemo(
        () => buildAssetOptions({ includedCryptoIds: new Set(supportedCryptoIds) }).assets,
        [buildAssetOptions, supportedCryptoIds],
    );
};
