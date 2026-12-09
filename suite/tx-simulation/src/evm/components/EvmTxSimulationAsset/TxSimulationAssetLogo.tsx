import { injectHasNetworkIcon } from '@suite-common/networks';
import { type EvmAssetDiff, type EvmAssetExposure } from '@suite-common/tx-simulation';
import { type Network } from '@suite-common/wallet-config';
import { IconCircle } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CoinsIcon } from '@trezor/icons';
import { TokenIcon, type TokenIconSize } from '@trezor/product-components';

interface TxSimulationAssetLogoProps {
    asset?: EvmAssetDiff['asset'] | EvmAssetExposure['asset'];
    assetType?: EvmAssetDiff['asset_type'] | EvmAssetExposure['asset_type'];
    network: Network;
    size?: TokenIconSize;
}

export function TxSimulationAssetLogo({
    asset,
    assetType,
    network,
    size = 32,
}: TxSimulationAssetLogoProps) {
    const { hasNetworkIcon } = useServices(injectHasNetworkIcon);
    const iconCircleSize = size === 20 ? 24 : size;
    const nativeSymbol = asset?.symbol?.toLowerCase();

    if (assetType === 'NATIVE' && nativeSymbol && hasNetworkIcon(nativeSymbol)) {
        return <TokenIcon networkSymbol={nativeSymbol} size={size} />;
    }

    if (asset?.symbol && 'address' in asset) {
        return (
            <TokenIcon
                networkSymbol={network.symbol}
                contractAddress={asset.address}
                size={size}
                placeholder={asset.name ?? asset.symbol}
            />
        );
    }

    return <IconCircle icon={CoinsIcon} size={iconCircleSize} intent="neutral" />;
}
