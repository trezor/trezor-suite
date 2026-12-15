import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetHoldingAccountKeys,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountKey } from '@suite-common/wallet-types';
import { type BottomSheetModalRef } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailAccountsBottomSheet } from './AssetDetailAccountsBottomSheet';
import { WRAPPED_NATIVE_ACTIONS, getWrapAssetFlow } from './AssetSettingsWrapAssetAction';
import { useNavigateToWrappedNativeFlow } from './useNavigateToWrappedNativeFlow';

type AssetDetailWrapAssetBottomSheetProps = {
    ref: BottomSheetModalRef;
    deviceKey: DeviceKey | undefined;
    onClose: () => void;
};

export const AssetDetailWrapAssetBottomSheet = ({
    ref,
    deviceKey,
    onClose,
}: AssetDetailWrapAssetBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const holdingAccountKeys = useSelector((state: AssetTableState) =>
        selectWalletAssetHoldingAccountKeys(state, assetKey, deviceKey),
    );
    const flow = getWrapAssetFlow(tokenContract);
    const navigateToWrapFlow = useNavigateToWrappedNativeFlow(networkSymbol);

    const handleAccountPress = (accountKey: AccountKey) => {
        onClose();
        navigateToWrapFlow(flow, accountKey);
    };

    return (
        <AssetDetailAccountsBottomSheet
            ref={ref}
            title={<Translation id={WRAPPED_NATIVE_ACTIONS[flow].labelId} />}
            accountKeys={holdingAccountKeys}
            contractAddress={tokenContract}
            onAccountPress={handleAccountPress}
        />
    );
};
