import { Translation } from '@suite/intl';
import { TokenName } from '@suite/token';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { useFormatters } from '@suite-common/formatters';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAssetDescriptionProps = {
    assetKey: WalletAssetKey;
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailAssetDescription = ({
    assetKey,
    deviceKey,
}: AssetDetailAssetDescriptionProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, deviceKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, deviceKey),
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
