import { type CryptoId } from 'invity-api';

import { type NetworkMetadata, selectNetworkConfigs } from '@suite-common/networks';
import { type QueryClient } from '@suite-common/react-query';

import { type BuyFormSelectorState, selectBuyFormCryptoId } from './buyFormSelectors';
import { getCachedTradingBuyCatalog } from '../../queries/catalogs/useTradingBuyCatalogQuery';
import {
    type TradingInfoCatalog,
    getCachedTradingInfoCatalog,
} from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { type TradingAssetOption } from '../../types';
import { getNetworkDecimalsWithFallback } from '../../utils';
import { createAssetOption } from '../../utils/createAssetOption';

export const getBuyFormAsset = (
    cryptoId: CryptoId,
    infoCatalog: TradingInfoCatalog | undefined,
    networkConfigs: readonly NetworkMetadata[],
): TradingAssetOption | undefined => {
    const coinInfo = infoCatalog?.coins[cryptoId];

    if (!coinInfo) {
        return undefined;
    }

    return (
        createAssetOption({
            cryptoId,
            coinInfo,
            platformInfo: infoCatalog.platforms[cryptoId],
            networkConfigs,
        }) ?? undefined
    );
};

export const getCachedBuyFormAsset = (
    queryClient: QueryClient | undefined,
    state: BuyFormSelectorState,
) =>
    getBuyFormAsset(
        selectBuyFormCryptoId(state),
        queryClient ? getCachedTradingInfoCatalog(queryClient) : undefined,
        selectNetworkConfigs(state),
    );

export const getCachedBuyFormAssetDecimals = (
    queryClient: QueryClient,
    state: BuyFormSelectorState,
    cryptoId: CryptoId,
) =>
    getNetworkDecimalsWithFallback(
        getBuyFormAsset(
            cryptoId,
            getCachedTradingInfoCatalog(queryClient),
            selectNetworkConfigs(state),
        )?.networkSymbol,
    );

export const getCachedBuyFormBuyInfo = (queryClient: QueryClient | undefined) =>
    queryClient ? getCachedTradingBuyCatalog(queryClient)?.buyInfo : undefined;
