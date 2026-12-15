import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetFiatValue,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetTokenDecimals,
    selectWalletAssetTokenSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { type WalletAssetKey, selectIsTokenFiatRateDisallowed } from '@suite-common/wallet-core';
import { areBaseCurrencyAmountsEqual } from '@suite-common/wallet-types';
import {
    type NativeAccountsRootState,
    selectHasDeviceAnyFailedAccountForNetworkSymbol,
} from '@suite-native/accounts';
import { Box, HStack, PressableOpacity, Text, VStack } from '@suite-native/atoms';
import { AssetYieldRateBadge } from '@suite-native/earn';
import {
    BaseCurrencyAmountFormatter,
    CompactCryptoAmountFormatter,
    CompactTokenAmountFormatter,
    asDecimalTokenAmount,
} from '@suite-native/formatters';
import { Icon } from '@suite-native/icons';
import {
    AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { TokenIcon } from '@suite-native/tokens';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AssetSymbol } from './AssetSymbol';

const rowStyle = prepareNativeStyle(utils => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: utils.spacings.sp12,
    paddingHorizontal: utils.spacings.sp16,
    paddingVertical: utils.spacings.sp12,
}));

type WalletAssetListItemProps = {
    assetKey: WalletAssetKey;
};

export const WalletAssetListItem = ({ assetKey }: WalletAssetListItemProps) => {
    const networkSymbol = useSelector((state: AssetTableState) =>
        selectWalletAssetNetworkSymbol(state, assetKey, undefined, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector((state: AssetTableState) =>
        selectWalletAssetContractAddress(
            state,
            assetKey,
            undefined,
            selectSelectedDeviceKey(state),
        ),
    );

    const tokenSymbol = useSelector((state: AssetTableState) =>
        selectWalletAssetTokenSymbol(state, assetKey, undefined, selectSelectedDeviceKey(state)),
    );
    const tokenDecimals = useSelector((state: AssetTableState) =>
        selectWalletAssetTokenDecimals(state, assetKey, undefined, selectSelectedDeviceKey(state)),
    );
    const amount = useSelector((state: AssetTableState) =>
        selectWalletAssetAmount(state, assetKey, undefined, selectSelectedDeviceKey(state)),
    );
    // Compared by value: one selector serves every row, so it can't keep each amount referentially stable.
    const fiatValue = useSelector(
        (state: AssetTableState) =>
            selectWalletAssetFiatValue(state, assetKey, selectSelectedDeviceKey(state)),
        areBaseCurrencyAmountsEqual,
    );

    const isFiatRateDisallowed = useSelector(
        (state: TokenDefinitionsRootState) =>
            networkSymbol !== undefined &&
            selectIsTokenFiatRateDisallowed(state, networkSymbol, contractAddress),
    );
    const hasAnyFailedAccount = useSelector(
        (state: NativeAccountsRootState) =>
            networkSymbol !== undefined &&
            selectHasDeviceAnyFailedAccountForNetworkSymbol(
                state,
                networkSymbol,
                selectSelectedDeviceKey(state),
            ),
    );

    const { applyStyle } = useNativeStyles();
    const { NetworkNameFormatter } = useFormatters();
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AppTabs>>();

    if (networkSymbol === undefined || amount === undefined) {
        return null;
    }

    const handlePress = () =>
        navigation.navigate(RootStackRoutes.AssetsStack, {
            screen: AssetsStackRoutes.AssetDetail,
            params: { networkSymbol, tokenContract: contractAddress },
        });

    return (
        <PressableOpacity
            onPress={handlePress}
            style={applyStyle(rowStyle)}
            testID={`@assets/wallet-asset/${networkSymbol}/${contractAddress ?? 'coin'}`}
        >
            <TokenIcon
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                size="medium"
                showNetworkIcon
            />
            <VStack flex={1} spacing="sp4">
                <HStack alignItems="center" justifyContent="space-between" spacing="sp8">
                    <HStack flex={1} alignItems="center" spacing="sp8">
                        <Box flexShrink={1}>
                            <AssetSymbol
                                isTruncated
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                variant="body-sm"
                                numberOfLines={1}
                            />
                        </Box>
                        <AssetYieldRateBadge
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                            tokenSymbol={tokenSymbol}
                            tokenDecimals={tokenDecimals}
                        />
                    </HStack>
                    {!hasAnyFailedAccount && !isFiatRateDisallowed && (
                        <BaseCurrencyAmountFormatter
                            value={fiatValue ?? null}
                            symbol={networkSymbol}
                            variant="body-sm"
                        />
                    )}
                </HStack>
                <HStack alignItems="center" justifyContent="space-between" spacing="sp8">
                    <Box flex={1}>
                        <Text variant="body-xs" color="contentSecondary" numberOfLines={1}>
                            <NetworkNameFormatter value={networkSymbol} />
                        </Text>
                    </Box>
                    {!hasAnyFailedAccount &&
                        (contractAddress ? (
                            <CompactTokenAmountFormatter
                                value={asDecimalTokenAmount(amount)}
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                variant="body-xs"
                                color="contentTertiary"
                            />
                        ) : (
                            <CompactCryptoAmountFormatter
                                value={amount}
                                symbol={networkSymbol}
                                variant="body-xs"
                                color="contentTertiary"
                            />
                        ))}
                </HStack>
            </VStack>
            {hasAnyFailedAccount && (
                <Icon
                    name="warning"
                    color="contentWarning"
                    size="medium"
                    testID="@assets/wallet-asset/failed-account-warning"
                />
            )}
        </PressableOpacity>
    );
};
