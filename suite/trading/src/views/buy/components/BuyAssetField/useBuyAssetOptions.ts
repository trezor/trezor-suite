import { useMemo } from 'react';

import { selectTradingBuySupportedCryptoIds, useTradingAssets } from '@suite-common/trading';

import { useBuyFormValue } from '../../hooks/useBuyFormValue';

export const useBuyAssetOptions = () => {
    const supportedCryptoIds = useBuyFormValue(selectTradingBuySupportedCryptoIds);
    const { buildAssetOptions } = useTradingAssets();

    return useMemo(
        () => buildAssetOptions({ includedCryptoIds: new Set(supportedCryptoIds) }).assets,
        [buildAssetOptions, supportedCryptoIds],
    );
};
