import {
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetFiatValue,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetTokenDecimals,
    selectWalletAssetTokenSymbol,
} from '@suite-common/assets';
import {
    type WalletAssetKey,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { isAccountFailed } from '@suite-common/wallet-utils';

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
    // As on the dashboard this Home replaces, the coin of a network with a failed account is
    // marked: what that account holds is missing from the total. A token cannot tell, as the
    // failed account's tokens are unknown.
    const hasFailedAccount = useSelector(
        state =>
            networkSymbol !== undefined &&
            contractAddress === undefined &&
            selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol).some(isAccountFailed),
    );

    if (networkSymbol === undefined) {
        return null;
    }

    return (
        <AssetTableRowView
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            badge={
                <AssetApyBadge
                    symbol={networkSymbol}
                    contractAddress={contractAddress}
                    tokenSymbol={tokenSymbol}
                    tokenDecimals={tokenDecimals}
                />
            }
            balance={
                amount === undefined
                    ? null
                    : { cryptoAmount: amount, fiatAmount: fiatAmount ?? null }
            }
            hasFailedAccount={hasFailedAccount}
            onOpen={() => openAsset({ networkSymbol, contractAddress })}
            hasBorderTop={hasBorderTop}
            assetNameTestId={assetNameTestId}
            data-testid={`@dashboard/home-asset-item/${networkSymbol}/${contractAddress ?? 'coin'}`}
        />
    );
};
