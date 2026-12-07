import { useFormatters } from '@suite-common/formatters';
import { getNetwork, isNetworkWithTokens } from '@suite-common/wallet-config';
import { Badge, Box, HStack, PressableOpacity, Text } from '@suite-native/atoms';
import { Icon, type IconName, TokenIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type SelectableAssetItemProps = {
    symbol: NetworkSymbol;
    rightIcon?: IconName;
    onPress?: (symbol: NetworkSymbol) => void;
};

const selectableAssetContentStyle = prepareNativeStyle(_ => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
}));

const tokensBadgeStyle = prepareNativeStyle(utils => ({
    paddingBottom: utils.spacings.sp2,
}));

export const SelectableNetworkItem = ({ symbol, onPress, rightIcon }: SelectableAssetItemProps) => {
    const { applyStyle } = useNativeStyles();
    const { DisplaySymbolFormatter } = useFormatters();

    const handlePress = () => {
        if (!onPress) return;
        onPress(symbol);
    };

    const networkName = getNetwork(symbol).name;

    const isNetworkSupportingTokens = isNetworkWithTokens(symbol);

    return (
        <PressableOpacity
            disabled={!onPress}
            onPress={handlePress}
            testID={`@onboarding/select-coin/${symbol}`}
        >
            <HStack alignItems="center" spacing="sp16">
                <TokenIcon tokenSymbol={symbol} networkSymbol={symbol} />
                <Box style={applyStyle(selectableAssetContentStyle)}>
                    <Box flex={1} justifyContent="space-between" alignItems="flex-start">
                        <Text variant="body-md">{networkName}</Text>
                        <HStack alignItems="center" justifyContent="center">
                            <Text variant="body-sm" color="contentSecondary">
                                <DisplaySymbolFormatter
                                    value={symbol}
                                    areAmountUnitsEnabled={false}
                                />
                            </Text>
                            {isNetworkSupportingTokens && (
                                <Box style={applyStyle(tokensBadgeStyle)}>
                                    <Badge
                                        label={<Translation id="generic.tokens" />}
                                        intent="neutral"
                                        size="small"
                                    />
                                </Box>
                            )}
                        </HStack>
                    </Box>
                </Box>
                {rightIcon && <Icon name={rightIcon} color="contentDisabled" size="large" />}
            </HStack>
        </PressableOpacity>
    );
};
