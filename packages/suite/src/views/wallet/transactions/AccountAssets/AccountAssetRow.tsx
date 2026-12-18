import { type TokenAddress, type TokenSymbol } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetApyBadge } from '#src/components/wallet/assets/AssetApyBadge';
import { AssetTableRowView } from '#src/components/wallet/assets/AssetTableRowView';
import { useOpenAsset } from '#src/components/wallet/assets/useOpenAsset';

type AccountAssetRowProps = {
    networkSymbol: NetworkSymbol;
    /** Left out for the account's coin. */
    contractAddress?: TokenAddress;
    tokenSymbol?: TokenSymbol;
    tokenDecimals?: number;
    balance: AssetBalance | null;
};

export const AccountAssetRow = ({
    networkSymbol,
    contractAddress,
    tokenSymbol,
    tokenDecimals,
    balance,
}: AccountAssetRowProps) => {
    const openAsset = useOpenAsset({ from: 'account-overview' });

    return (
        <AssetTableRowView
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            badge={
                <AssetApyBadge
                    symbol={networkSymbol}
                    contractAddress={contractAddress}
                    tokenSymbol={tokenSymbol ?? null}
                    tokenDecimals={tokenDecimals}
                />
            }
            balance={balance}
            onOpen={() => openAsset({ networkSymbol, contractAddress })}
            data-testid={`@wallet/account-asset/${networkSymbol}/${contractAddress ?? 'coin'}`}
        />
    );
};
