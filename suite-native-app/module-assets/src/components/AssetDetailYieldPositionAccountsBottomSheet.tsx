import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetAccounts,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { AssetSymbol } from '@suite-native/assets';
import { BottomSheetModal, type BottomSheetModalRef, Card, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailAccountListItem } from './AssetDetailAccountListItem';

type AssetDetailYieldPositionAccountsBottomSheetProps = {
    ref: BottomSheetModalRef;
    onAccountPress: (accountKey: AccountKey) => void;
};

export const AssetDetailYieldPositionAccountsBottomSheet = ({
    ref,
    onAccountPress,
}: AssetDetailYieldPositionAccountsBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const accounts = useSelector((state: AssetTableState) =>
        selectWalletAssetAccounts(state, assetKey),
    );

    return (
        <BottomSheetModal
            ref={ref}
            title={<Translation id="moduleAccounts.accountDetail.stablecoinYield.managePosition" />}
            subtitle={
                <Translation
                    id="moduleAssets.assetDetailScreen.accountsSheet.subtitle"
                    values={{
                        assetName: (
                            <AssetSymbol
                                isTruncated
                                networkSymbol={networkSymbol}
                                contractAddress={tokenContract}
                                variant="body-sm"
                                color="contentSecondary"
                            />
                        ),
                        networkName: getNetwork(networkSymbol).name,
                    }}
                />
            }
            isCloseDisplayed
        >
            <VStack marginTop="sp16">
                <Card noPadding>
                    {accounts.map(account => (
                        <AssetDetailAccountListItem
                            key={account.key}
                            accountKey={account.key}
                            contractAddress={tokenContract}
                            onAccountPress={onAccountPress}
                        />
                    ))}
                </Card>
            </VStack>
        </BottomSheetModal>
    );
};
