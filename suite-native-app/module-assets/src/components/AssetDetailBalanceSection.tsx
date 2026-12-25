import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetDetailState,
    type AssetTableState,
    selectHasWalletAsset,
    selectWalletAssetAccountKeysCount,
    selectWalletAssetAmount,
    selectWalletAssetFiatValue,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { selectIsTokenFiatRateDisallowed } from '@suite-common/wallet-core';
import { areBaseCurrencyAmountsEqual } from '@suite-common/wallet-types';
import { VStack } from '@suite-native/atoms';
import {
    BaseCurrencyAmountHeaderFormatter,
    ExactCryptoAmountFormatter,
    ExactTokenAmountFormatter,
    asDecimalTokenAmount,
} from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';

import { useOpenAssetDetailAccounts } from './AssetDetailAccountsBottomSheetProvider';
import { AssetDetailSectionHeader } from './AssetDetailSectionHeader';

export const AssetDetailBalanceSection = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const hasWalletAsset = useSelector((state: AssetTableState) =>
        selectHasWalletAsset(state, assetKey),
    );
    const amount =
        useSelector((state: AssetTableState) => selectWalletAssetAmount(state, assetKey)) ?? '0';
    const fiatValue = useSelector(
        (state: AssetTableState) => selectWalletAssetFiatValue(state, assetKey),
        areBaseCurrencyAmountsEqual,
    );
    const accountCount = useSelector((state: AssetDetailState) =>
        selectWalletAssetAccountKeysCount(state, networkSymbol, tokenContract),
    );
    const isFiatRateDisallowed = useSelector((state: TokenDefinitionsRootState) =>
        selectIsTokenFiatRateDisallowed(state, networkSymbol, tokenContract),
    );
    const openAccountsModal = useOpenAssetDetailAccounts();

    if (accountCount === 0) {
        return null;
    }

    return (
        <VStack paddingHorizontal="sp20" spacing="sp16">
            <AssetDetailSectionHeader
                title={
                    <Translation id="moduleAssets.assetDetailScreen.balanceSection.balanceTitle" />
                }
                linkLabel={
                    <Translation
                        id="moduleAssets.assetDetailScreen.balanceSection.allAccountsButton"
                        values={{ count: accountCount }}
                    />
                }
                onPress={openAccountsModal}
                testID="@assets/asset-detail/all-accounts-button"
            />

            <VStack spacing="sp4">
                {hasWalletAsset && !isFiatRateDisallowed && (
                    <BaseCurrencyAmountHeaderFormatter
                        value={fiatValue ?? null}
                        variant="headline-sm"
                        symbol={networkSymbol}
                        tokenAddress={tokenContract}
                        isDiscreet
                    />
                )}
                {tokenContract === undefined ? (
                    <ExactCryptoAmountFormatter
                        value={amount}
                        symbol={networkSymbol}
                        color="contentPrimary"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    />
                ) : (
                    <ExactTokenAmountFormatter
                        value={asDecimalTokenAmount(amount)}
                        networkSymbol={networkSymbol}
                        contractAddress={tokenContract}
                        color="contentPrimary"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    />
                )}
            </VStack>
        </VStack>
    );
};
