import { type Network } from '@suite-common/wallet-config';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type NetworkAsset } from './networkAssetCatalog';
import { type RankedTokenStructure } from './tokenDefinitionsTypes';

export type RepresentativeAsset = Pick<NetworkAsset, 'symbol' | 'contract'>;

export const MAX_REPRESENTATIVE_ASSETS = 5;

type BuildNetworkRepresentativeAssetsParams = {
    networks: readonly Network[];
    definitions: RankedTokenStructure;
};

export const buildNetworkRepresentativeAssets = ({
    networks,
    definitions,
}: BuildNetworkRepresentativeAssetsParams): Map<NetworkSymbol, RepresentativeAsset[]> => {
    const assetsByNetwork = new Map<NetworkSymbol, RepresentativeAsset[]>();
    const remainingPlatforms = new Map<string, Network>();
    const includedContracts = new Set<string>();

    for (const network of networks) {
        if (network.testnet) continue;

        assetsByNetwork.set(network.symbol, [{ symbol: network.displaySymbol }]);
        if (network.coingeckoId && network.features.includes('tokens')) {
            remainingPlatforms.set(network.coingeckoId, network);
        }
    }

    // The catalogue is ordered by descending market cap, with unranked entries last.
    for (const token of definitions) {
        if (remainingPlatforms.size === 0 || token.marketCap === 0) break;

        const network = remainingPlatforms.get(token.assetPlatformId);
        if (!network) continue;

        const contract = getContractAddressForNetworkSymbol(network.symbol, token.address);
        const key = `${network.symbol}:${contract}`;
        if (includedContracts.has(key)) continue;

        includedContracts.add(key);
        const assets = assetsByNetwork.get(network.symbol);
        if (!assets) continue;

        assets.push({ symbol: token.symbol.toUpperCase(), contract: token.address });
        if (assets.length === MAX_REPRESENTATIVE_ASSETS) {
            remainingPlatforms.delete(token.assetPlatformId);
        }
    }

    return assetsByNetwork;
};

export const getEvmRepresentativeAssets = (
    networks: readonly NetworkSymbol[],
    assetsByNetwork: ReadonlyMap<NetworkSymbol, readonly RepresentativeAsset[]>,
) => {
    const assets: (RepresentativeAsset & { networkSymbol: NetworkSymbol })[] = [];
    const shown = new Set<string>();

    // Preview one token per network. When ETH repeats, use the next distinct ranked token.
    for (const networkSymbol of networks) {
        const asset = assetsByNetwork.get(networkSymbol)?.find(({ symbol }) => !shown.has(symbol));
        if (!asset) continue;

        assets.push({ ...asset, networkSymbol });
        shown.add(asset.symbol);
        if (assets.length === MAX_REPRESENTATIVE_ASSETS) break;
    }

    return assets;
};
