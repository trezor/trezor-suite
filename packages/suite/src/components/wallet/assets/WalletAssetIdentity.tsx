import { type ReactNode } from 'react';

import { AssetIcon, AssetItemIdentity, AssetItemIdentityLayout, AssetName } from '@suite/assets';
import { useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { isEvmAccountNetwork } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { NetworkIconBadge } from '@trezor/product-components';

type WalletAssetIdentityProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    badge?: ReactNode;
    'data-testid'?: string;
};

export const WalletAssetIdentity = (props: WalletAssetIdentityProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const { networkSymbol, contractAddress, badge, 'data-testid': testId } = props;

    const network = getNetwork(networkSymbol);
    if (
        contractAddress !== undefined ||
        !isEvmAccountNetwork(networkSymbol) ||
        network.nativeAssetCryptoId !== network.tradeCryptoId
    ) {
        return <AssetItemIdentity {...props} showNetworkIcon />;
    }

    return (
        <AssetItemIdentityLayout
            icon={
                <NetworkIconBadge networkSymbol={networkSymbol} parentSize={40}>
                    <AssetIcon networkSymbol={networkSymbol} size={40} />
                </NetworkIconBadge>
            }
            primaryContent={<AssetName networkSymbol={networkSymbol} />}
            secondaryContent={<NetworkNameFormatter value={networkSymbol} />}
            badge={badge}
            data-testid={testId}
        />
    );
};
