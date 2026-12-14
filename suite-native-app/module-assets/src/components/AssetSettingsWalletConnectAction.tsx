import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceKey } from '@suite-common/suite-types';
import { isWalletConnectSupportedNetwork } from '@suite-common/walletconnect';
import { type NativeDeviceRootState, selectIsAppConnectionAvailable } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import {
    type AssetsStackParamList,
    type AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSettingsAction } from './AssetSettingsAction';

type NavigationProps = StackToStackCompositeNavigationProps<
    AssetsStackParamList,
    AssetsStackRoutes.AssetDetail,
    RootStackParamList
>;

type AssetSettingsWalletConnectActionProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol;
    onClose: () => void;
};

export const AssetSettingsWalletConnectAction = ({
    deviceKey,
    networkSymbol,
    onClose,
}: AssetSettingsWalletConnectActionProps) => {
    const navigation = useNavigation<NavigationProps>();
    const isAppConnectionAvailable = useSelector((state: NativeDeviceRootState) =>
        selectIsAppConnectionAvailable(state, deviceKey),
    );

    if (!isWalletConnectSupportedNetwork(networkSymbol) || !isAppConnectionAvailable) {
        return null;
    }

    const handleOpenWalletConnect = () => {
        onClose();
        navigation.navigate(RootStackRoutes.WalletConnectPair);
    };

    return (
        <AssetSettingsAction
            iconName="walletConnect"
            label={<Translation id="moduleConnectPopup.walletConnect.title" />}
            onPress={handleOpenWalletConnect}
            testID="@asset-detail/settings/wallet-connect-button"
        />
    );
};
