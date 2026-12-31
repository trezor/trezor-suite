import { Translation } from '@suite/intl';
import {
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetFiatValue,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetTokenDecimals,
    selectWalletAssetTokenSymbol,
} from '@suite-common/assets';
import { selectDeviceStakingEarningStatus } from '@suite-common/earn-staking';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Badge } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

import { AssetApyBadge } from '#src/components/wallet/assets/AssetApyBadge';
import { AssetTableRowView } from '#src/components/wallet/assets/AssetTableRowView';
import { useOpenAsset } from '#src/components/wallet/assets/useOpenAsset';
import { useSelector } from '#src/hooks/suite/useSelector';

type HomeAssetRowContainerProps = {
    assetKey: WalletAssetKey;
    hasBorderTop?: boolean;
    assetNameTestId?: string;
};

export const HomeAssetRowContainer = ({
    assetKey,
    hasBorderTop,
    assetNameTestId,
}: HomeAssetRowContainerProps) => {
    const openAsset = useOpenAsset({ from: 'home-asset-table' });
    const networkSymbol = useSelector(state => selectWalletAssetNetworkSymbol(state, assetKey));
    const contractAddress = useSelector(state => selectWalletAssetContractAddress(state, assetKey));
    const tokenSymbol = useSelector(state => selectWalletAssetTokenSymbol(state, assetKey));
    const tokenDecimals = useSelector(state => selectWalletAssetTokenDecimals(state, assetKey));
    const amount = useSelector(state => selectWalletAssetAmount(state, assetKey));

    const fiatAmount = useSelector(state => selectWalletAssetFiatValue(state, assetKey));

    const isStakeNotEarning = useSelector(
        state =>
            networkSymbol !== undefined &&
            contractAddress === undefined &&
            selectDeviceStakingEarningStatus(state, networkSymbol) === 'not-earning',
    );

    if (networkSymbol === undefined) {
        return null;
    }

    return (
        <AssetTableRowView
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            badge={
                isStakeNotEarning ? (
                    <Badge intent="warning" size="small" iconLeft={WarningIcon}>
                        <Translation id="TR_STAKING_REWARDS_REDUCED" />
                    </Badge>
                ) : (
                    <AssetApyBadge
                        symbol={networkSymbol}
                        contractAddress={contractAddress}
                        tokenSymbol={tokenSymbol}
                        tokenDecimals={tokenDecimals}
                    />
                )
            }
            balance={
                amount === undefined
                    ? null
                    : { cryptoAmount: amount, fiatAmount: fiatAmount ?? null }
            }
            onOpen={() => openAsset({ networkSymbol, contractAddress })}
            hasBorderTop={hasBorderTop}
            assetNameTestId={assetNameTestId}
            data-testid={`@dashboard/home-asset-item/${networkSymbol}/${contractAddress ?? 'coin'}`}
        />
    );
};
