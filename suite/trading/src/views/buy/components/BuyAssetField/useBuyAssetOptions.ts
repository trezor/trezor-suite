import { useTradingAssets, useTradingBuySupportedCryptoIds } from '@suite-common/trading';

export const useBuyAssetOptions = () => {
    const supportedCryptoIds = useTradingBuySupportedCryptoIds();
    const { buildAssetOptions } = useTradingAssets();

    return buildAssetOptions({ includedCryptoIds: new Set(supportedCryptoIds) }).assets;
};
