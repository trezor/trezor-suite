import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { type AssetsRootState, selectAssetTokenInfo } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { AssetSymbol } from '@suite-native/assets';
import { BottomSheetModal, type BottomSheetModalRef, VStack } from '@suite-native/atoms';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';

import { AssetSettingsAccountsAction } from './AssetSettingsAccountsAction';
import { AssetSettingsDeactivateTokenAction } from './AssetSettingsDeactivateTokenAction';
import { AssetSettingsDivider } from './AssetSettingsDivider';
import { AssetSettingsExplorerAction } from './AssetSettingsExplorerAction';
import { AssetSettingsHideTokenAction } from './AssetSettingsHideTokenAction';
import { AssetSettingsNetworkSection } from './AssetSettingsNetworkSection';
import { AssetSettingsSignVerifyAction } from './AssetSettingsSignVerifyAction';
import { AssetSettingsTokenDetailsSection } from './AssetSettingsTokenDetailsSection';
import { AssetSettingsWalletConnectAction } from './AssetSettingsWalletConnectAction';
import { AssetSettingsWrapAssetAction } from './AssetSettingsWrapAssetAction';

type AssetSettingsBottomSheetProps = {
    ref: BottomSheetModalRef;
    deviceKey: DeviceKey | undefined;
    onOpenAccounts: () => void;
    onOpenSignVerifyAccounts: () => void;
    onOpenWrappedNativeAccounts: () => void;
    onOpenDeactivateTokenAccounts: () => void;
    onClose: () => void;
};

export const AssetSettingsBottomSheet = ({
    ref,
    deviceKey,
    onOpenAccounts,
    onOpenSignVerifyAccounts,
    onOpenWrappedNativeAccounts,
    onOpenDeactivateTokenAccounts,
    onClose,
}: AssetSettingsBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const tokenInfo = useSelector((state: AssetsRootState) =>
        selectAssetTokenInfo(state, networkSymbol, tokenContract, deviceKey),
    );

    return (
        <BottomSheetModal
            ref={ref}
            title={
                <AssetSymbol
                    isTruncated
                    networkSymbol={networkSymbol}
                    contractAddress={tokenContract}
                    variant="headline-sm"
                />
            }
            isCloseDisplayed
        >
            <VStack spacing="sp24" paddingBottom="sp16">
                <VStack spacing="sp6">
                    <AssetSettingsNetworkSection networkSymbol={networkSymbol} />
                    <AssetSettingsDivider />
                </VStack>
                {tokenInfo && (
                    <VStack spacing="sp6">
                        <AssetSettingsTokenDetailsSection
                            deviceKey={deviceKey}
                            networkSymbol={networkSymbol}
                            tokenContract={tokenContract}
                        />
                        <AssetSettingsDivider />
                    </VStack>
                )}
                <AssetSettingsAccountsAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onOpenAccounts={onOpenAccounts}
                />
                <AssetSettingsSignVerifyAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onOpenSignVerifyAccounts={onOpenSignVerifyAccounts}
                    onClose={onClose}
                />
                <AssetSettingsWrapAssetAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onOpenAccountsList={onOpenWrappedNativeAccounts}
                    onClose={onClose}
                />
                <AssetSettingsWalletConnectAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    onClose={onClose}
                />
                <AssetSettingsHideTokenAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onClose={onClose}
                />
                <AssetSettingsDeactivateTokenAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onOpenDeactivateTokenAccounts={onOpenDeactivateTokenAccounts}
                    onClose={onClose}
                />
                <AssetSettingsExplorerAction
                    deviceKey={deviceKey}
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    onClose={onClose}
                />
            </VStack>
        </BottomSheetModal>
    );
};
