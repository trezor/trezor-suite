import { type ReactNode } from 'react';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { getNetwork } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { AssetSymbol } from '@suite-native/assets';
import { BottomSheetModal, type BottomSheetModalRef, Card, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailAccountListItem } from './AssetDetailAccountListItem';

type AssetDetailAccountsBottomSheetProps = {
    ref: BottomSheetModalRef;
    title: ReactNode;
    accountKeys: readonly AccountKey[];
    onAccountPress: (accountKey: AccountKey) => void;
};

export const AssetDetailAccountsBottomSheet = ({
    ref,
    title,
    accountKeys,
    onAccountPress,
}: AssetDetailAccountsBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;

    return (
        <BottomSheetModal
            ref={ref}
            title={title}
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
                    {accountKeys.map(accountKey => (
                        <AssetDetailAccountListItem
                            key={accountKey}
                            accountKey={accountKey}
                            contractAddress={tokenContract}
                            onAccountPress={onAccountPress}
                        />
                    ))}
                </Card>
            </VStack>
        </BottomSheetModal>
    );
};
