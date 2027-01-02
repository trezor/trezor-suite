import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetAccounts,
} from '@suite-common/assets';
import { useYieldVaultByOutputTokenAddress } from '@suite-common/earn-stablecoin';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailYieldPositionCard } from './AssetDetailYieldPositionCard';

type AssetDetailYieldPositionProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailYieldPosition = ({ assetKey }: AssetDetailYieldPositionProps) => {
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const accounts = useSelector(state => selectWalletAssetAccounts(state, assetKey));
    const vault = useYieldVaultByOutputTokenAddress({
        networkSymbol,
        outputTokenAddress: contractAddress,
    });

    if (
        networkSymbol === undefined ||
        contractAddress === undefined ||
        vault === null ||
        accounts.length === 0
    ) {
        return null;
    }

    return (
        <AssetDetailYieldPositionCard
            assetKey={assetKey}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            accounts={accounts}
            vault={vault}
        />
    );
};
