import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetKey,
    selectWalletAssetSignVerifyAccounts,
} from '@suite-common/assets';
import {
    type DeviceRootState,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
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

type AssetSettingsSignVerifyActionProps = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onOpenSignVerifyAccounts: () => void;
    onClose: () => void;
};

export const AssetSettingsSignVerifyAction = ({
    networkSymbol,
    tokenContract,
    onOpenSignVerifyAccounts,
    onClose,
}: AssetSettingsSignVerifyActionProps) => {
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const signVerifyAccounts = useSelector((state: AssetTableState) =>
        selectWalletAssetSignVerifyAccounts(state, assetKey),
    );
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDeviceKey),
    );
    const navigation = useNavigation<NavigationProps>();

    if (isPortfolioTrackerDevice || signVerifyAccounts.length === 0) {
        return null;
    }

    const handleOpenSignVerify = () => {
        const [onlyAccount] = signVerifyAccounts;

        if (signVerifyAccounts.length === 1 && onlyAccount !== undefined) {
            onClose();
            navigation.navigate(RootStackRoutes.SignVerify, { accountKey: onlyAccount.key });

            return;
        }

        onOpenSignVerifyAccounts();
    };

    return (
        <AssetSettingsAction
            iconName="shieldWarning"
            label={
                <Translation id="moduleAccountManagement.accountSettingsScreen.signAndVerifyButton" />
            }
            onPress={handleOpenSignVerify}
            testID="@asset-detail/settings/sign-verify-button"
        />
    );
};
