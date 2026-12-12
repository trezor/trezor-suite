import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type TradingAssetOption,
    buildTradeableAssetSearchIndex,
    orderTradeableAssetsByOwnership,
    selectTradeableAssetBalances,
    usePreferredCurrencyUsdThreshold,
    useTradingAssets,
} from '@suite-common/trading';

import { type AssetSelectOption } from './assetSelectTypes';

const toAssetSelectOption = (asset: TradingAssetOption): AssetSelectOption => ({
    id: asset.id,
    networkSymbol: asset.networkSymbol,
    contractAddress: asset.isNativeToken ? undefined : asset.contractAddress,
    searchFields: {
        name: asset.displaySymbolName ?? asset.name,
        symbol: asset.displaySymbol,
        networkName: asset.networkName,
        networkSymbol: asset.networkSymbol,
        contractAddress: asset.contractAddress ?? '',
    },
});

const getOptionCryptoId = (option: AssetSelectOption) => option.id;
const getOptionSearchFields = (option: AssetSelectOption) => option.searchFields;

export const useAssetSelectOptions = (supportedCryptoIds: CryptoId[]) => {
    const balances = useSelector(selectTradeableAssetBalances);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const threshold = usePreferredCurrencyUsdThreshold();
    const { buildAssetOptions } = useTradingAssets();

    const { assets } = buildAssetOptions({ includedCryptoIds: new Set(supportedCryptoIds) });
    const assetOptions = assets.map(toAssetSelectOption);
    const searchIndex = buildTradeableAssetSearchIndex({
        assets: assetOptions,
        getSearchFields: getOptionSearchFields,
    });
    const options = orderTradeableAssetsByOwnership({
        assets: assetOptions,
        balances,
        threshold,
        getAssetCryptoId: getOptionCryptoId,
    });

    const networksInList = new Set(assets.map(asset => asset.networkSymbol));
    const networks = supportedNetworks.filter(symbol => networksInList.has(symbol));

    return { options, networks, searchIndex, balances };
};
