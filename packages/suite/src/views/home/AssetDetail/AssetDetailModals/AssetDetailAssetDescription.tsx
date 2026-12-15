import { Translation } from '@suite/intl';
import { TokenName } from '@suite/token';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAssetDescriptionProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailAssetDescription = ({ assetKey }: AssetDetailAssetDescriptionProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectSelectedDeviceKey(state)),
    );

    if (networkSymbol === undefined) {
        return null;
    }

    const networkName = <NetworkNameFormatter value={networkSymbol} />;

    if (contractAddress === undefined) {
        return networkName;
    }

    return (
        <Translation
            id="TR_GLOBAL_RECEIVE_ASSET_ON_NETWORK"
            values={{
                asset: <TokenName networkSymbol={networkSymbol} tokenContract={contractAddress} />,
                network: networkName,
            }}
        />
    );
};
