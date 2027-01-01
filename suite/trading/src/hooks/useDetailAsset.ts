import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import {
    type NetworksRootState,
    selectIsNativeTokenNetworkNameRedundant,
} from '@suite-common/networks';
import { cryptoIdToNetworkSymbolAndContractAddress, useTradingAssets } from '@suite-common/trading';

export const useDetailAsset = (cryptoId: CryptoId | undefined) => {
    const { createAssetOptionFromCryptoId } = useTradingAssets();
    const asset = createAssetOptionFromCryptoId(cryptoId);
    const isNetworkNameRedundant = useSelector((state: NetworksRootState) =>
        selectIsNativeTokenNetworkNameRedundant(state, asset.networkSymbol),
    );

    return {
        isLoading: asset.id !== cryptoId,
        asset: {
            networkSymbol: asset.networkSymbol,
            contractAddress: asset.isNativeToken ? undefined : asset.contractAddress,
            showNetworkIcon: !asset.isNativeToken || !isNetworkNameRedundant,
        },
        currencyInfo: cryptoIdToNetworkSymbolAndContractAddress(cryptoId),
    };
};
