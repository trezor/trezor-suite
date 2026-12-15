import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetKey,
    selectWalletAssetSignVerifyAccounts,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type AccountKey } from '@suite-common/wallet-types';
import { type BottomSheetModalRef } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type AssetsStackParamList,
    type AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';

import { AssetDetailAccountsBottomSheet } from './AssetDetailAccountsBottomSheet';

type NavigationProps = StackToStackCompositeNavigationProps<
    AssetsStackParamList,
    AssetsStackRoutes.AssetDetail,
    RootStackParamList
>;

type AssetDetailSignVerifyBottomSheetProps = {
    ref: BottomSheetModalRef;
    onClose: () => void;
};

export const AssetDetailSignVerifyBottomSheet = ({
    ref,
    onClose,
}: AssetDetailSignVerifyBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const signVerifyAccounts = useSelector((state: AssetTableState) =>
        selectWalletAssetSignVerifyAccounts(
            state,
            assetKey,
            undefined,
            selectSelectedDeviceKey(state),
        ),
    );
    const navigation = useNavigation<NavigationProps>();

    const handleAccountPress = (accountKey: AccountKey) => {
        onClose();
        navigation.navigate(RootStackRoutes.SignVerify, { accountKey });
    };

    return (
        <AssetDetailAccountsBottomSheet
            ref={ref}
            title={
                <Translation id="moduleAccountManagement.accountSettingsScreen.signAndVerifyButton" />
            }
            accountKeys={signVerifyAccounts.map(account => account.key)}
            contractAddress={undefined}
            onAccountPress={handleAccountPress}
        />
    );
};
