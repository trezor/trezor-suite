import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetHoldingAccountKeys,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountKey } from '@suite-common/wallet-types';
import { Button, Divider, Text, VStack, useBottomSheetModal } from '@suite-native/atoms';
import {
    useYieldDetailNavigation,
    useYieldEntryNavigationAnalytics,
    useYieldVaultByOutputTokenAddress,
} from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailAccountsBottomSheet } from './AssetDetailAccountsBottomSheet';

type AssetDetailYieldPositionSectionProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailYieldPositionSection = ({
    deviceKey,
}: AssetDetailYieldPositionSectionProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const accountKeys = useSelector((state: AssetTableState) =>
        selectWalletAssetHoldingAccountKeys(state, assetKey, deviceKey),
    );
    const vault = useYieldVaultByOutputTokenAddress({
        networkSymbol,
        outputTokenAddress: tokenContract,
    });
    const { navigateToYieldDetail } = useYieldDetailNavigation();
    const reportYieldEntryNavigation = useYieldEntryNavigationAnalytics();
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    if (tokenContract === undefined || vault === null || accountKeys.length === 0) {
        return null;
    }

    const openYieldDetail = (accountKey: AccountKey) => {
        reportYieldEntryNavigation({
            destination: 'vault-detail',
            from: 'asset-detail',
            item: { networkSymbol, yieldId: vault.id },
        });
        navigateToYieldDetail({ accountKey, tokenContract });
    };

    const handleManagePositionPress = () => {
        const [onlyAccountKey] = accountKeys;

        if (accountKeys.length === 1 && onlyAccountKey !== undefined) {
            openYieldDetail(onlyAccountKey);

            return;
        }

        openModal();
    };

    const handleAccountPress = (accountKey: AccountKey) => {
        closeModal();
        openYieldDetail(accountKey);
    };

    return (
        <>
            <Divider />
            <VStack paddingHorizontal="sp20" spacing="sp12">
                <Text variant="body-xs" color="contentSecondary">
                    <Translation id="earn.defiYield" />
                </Text>
                <Text variant="body-sm">
                    <Translation id="moduleAccounts.accountDetail.stablecoinYield.defiYieldInfoText" />
                </Text>
                <Button
                    intent="brand"
                    priority="secondary"
                    size="medium"
                    onPress={handleManagePositionPress}
                    testID="@assets/asset-detail/manage-yield-position-button"
                >
                    <Translation id="moduleAccounts.accountDetail.stablecoinYield.managePosition" />
                </Button>
            </VStack>
            <AssetDetailAccountsBottomSheet
                ref={bottomSheetRef}
                title={
                    <Translation id="moduleAccounts.accountDetail.stablecoinYield.managePosition" />
                }
                accountKeys={accountKeys}
                contractAddress={tokenContract}
                onAccountPress={handleAccountPress}
            />
        </>
    );
};
