import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetAccounts,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { Button, Divider, Text, VStack } from '@suite-native/atoms';
import {
    useYieldDetailNavigation,
    useYieldEntryNavigationAnalytics,
    useYieldVaultByOutputTokenAddress,
} from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

export const AssetDetailYieldPositionSection = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const accounts = useSelector((state: AssetTableState) =>
        selectWalletAssetAccounts(state, assetKey),
    );
    const vault = useYieldVaultByOutputTokenAddress({
        networkSymbol,
        outputTokenAddress: tokenContract,
    });
    const { navigateToYieldDetail } = useYieldDetailNavigation();
    const reportYieldEntryNavigation = useYieldEntryNavigationAnalytics();

    const [onlyAccount] = accounts;

    if (
        tokenContract === undefined ||
        vault === null ||
        accounts.length !== 1 ||
        onlyAccount === undefined
    ) {
        return null;
    }

    const handleManagePositionPress = () => {
        reportYieldEntryNavigation({
            destination: 'vault-detail',
            from: 'asset-detail',
            item: { networkSymbol, yieldId: vault.id },
        });
        navigateToYieldDetail({ accountKey: onlyAccount.key, tokenContract });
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
        </>
    );
};
