import { useSelector } from 'react-redux';

import {
    type AssetExplorerState,
    type AssetTableState,
    selectWalletAssetExplorerUrl,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { Translation } from '@suite-native/intl';
import { useOpenLink } from '@suite-native/link';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSettingsAction } from './AssetSettingsAction';
import { AssetSettingsDivider } from './AssetSettingsDivider';

type AssetSettingsExplorerActionProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onClose: () => void;
};

export const AssetSettingsExplorerAction = ({
    deviceKey,
    networkSymbol,
    tokenContract,
    onClose,
}: AssetSettingsExplorerActionProps) => {
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const explorerUrl = useSelector((state: AssetExplorerState) =>
        selectWalletAssetExplorerUrl(state, assetKey, deviceKey),
    );
    const openLink = useOpenLink();

    if (explorerUrl === undefined) return null;

    const handleOpenExplorer = () => {
        onClose();
        openLink(explorerUrl);
    };

    return (
        <>
            <AssetSettingsDivider />
            <AssetSettingsAction
                iconName="arrowUpRight"
                label={<Translation id="moduleAssets.assetDetailScreen.settings.viewInExplorer" />}
                onPress={handleOpenExplorer}
                testID="@asset-detail/settings/explorer-button"
            />
        </>
    );
};
