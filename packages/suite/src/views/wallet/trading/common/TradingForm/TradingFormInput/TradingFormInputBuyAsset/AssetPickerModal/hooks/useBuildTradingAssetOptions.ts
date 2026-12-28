import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type AssetPickerRow } from '@suite/assets';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type TradeableAssetSearchFields,
    type TradingAssetOption,
    buildTradeableAssetSearchIndex,
    filterTradeableAssetsBySearch,
    orderTradeableAssetsByOwnership,
    selectTradeableAssetBalances,
    usePreferredCurrencyUsdThreshold,
    useTradingAssets,
} from '@suite-common/trading';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useAssetsContext } from '../../../TradingFormInputAssetPicker/AssetOptionsContext';

const getAssetCryptoId = (asset: TradingAssetOption) => asset.id;

const getAssetSearchFields = (asset: TradingAssetOption): TradeableAssetSearchFields => ({
    name: asset.displaySymbolName ?? asset.name,
    symbol: asset.displaySymbol,
    networkName: asset.networkName,
    networkSymbol: asset.networkSymbol,
    contractAddress: asset.contractAddress ?? '',
});

type UseBuildTradingAssetOptionsParams = {
    search: string;
    networkSymbol: NetworkSymbol | undefined;
};

export function useBuildTradingAssetOptions({
    search,
    networkSymbol,
}: UseBuildTradingAssetOptionsParams) {
    const { includedCryptoIds } = useAssetsContext();
    const { buildAssetOptions } = useTradingAssets();
    const balances = useSelector(selectTradeableAssetBalances);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const preferredCurrencyUsdThreshold = usePreferredCurrencyUsdThreshold();

    const includedAssets = useMemo(
        () => buildAssetOptions({ includedCryptoIds }).assets,
        [buildAssetOptions, includedCryptoIds],
    );

    const searchIndex = useMemo(
        () =>
            buildTradeableAssetSearchIndex({
                assets: includedAssets,
                getSearchFields: getAssetSearchFields,
            }),
        [includedAssets],
    );

    const orderedAssets = useMemo(
        () =>
            orderTradeableAssetsByOwnership({
                assets: includedAssets,
                balances,
                threshold: preferredCurrencyUsdThreshold,
                getAssetCryptoId,
            }),
        [includedAssets, balances, preferredCurrencyUsdThreshold],
    );

    const networks = useMemo(() => {
        const networksInList = new Set(includedAssets.map(asset => asset.networkSymbol));

        return supportedNetworks.filter(symbol => networksInList.has(symbol));
    }, [includedAssets, supportedNetworks]);

    const rows = useMemo(() => {
        const assetsFilteredByNetwork = networkSymbol
            ? orderedAssets.filter(asset => asset.networkSymbol === networkSymbol)
            : orderedAssets;

        return filterTradeableAssetsBySearch({
            assets: assetsFilteredByNetwork,
            searchIndex,
            search,
        }).map((asset): AssetPickerRow<TradingAssetOption> => ({
            networkSymbol: asset.networkSymbol,
            contractAddress: asset.isNativeToken ? undefined : asset.contractAddress,
            balance: balances.get(asset.id),
            'data-testid': `@asset-picker/buy/option/asset/${asset.id}`,
            value: asset,
        }));
    }, [orderedAssets, networkSymbol, searchIndex, search, balances]);

    return { rows, networks };
}
