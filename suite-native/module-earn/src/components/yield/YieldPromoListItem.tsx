import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DiscoveryRootState,
    type YieldPromoListItem as YieldPromoListItemType,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Box, BoxSkeleton, HStack, PressableOpacity, Text } from '@suite-native/atoms';
import { TokenIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const promoItemStyle = prepareNativeStyle(utils => ({
    paddingVertical: utils.spacings.sp12,
    minHeight: 70,
}));

const accountDescriptionStyle = prepareNativeStyle(_ => ({
    flexShrink: 1,
}));

const valuesContainerStyle = prepareNativeStyle(utils => ({
    maxWidth: '40%',
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingLeft: utils.spacings.sp8,
}));

type YieldPromoListItemProps = {
    deviceKey: DeviceKey | undefined;
    item: YieldPromoListItemType;
    onPress: (item: YieldPromoListItemType) => void;
};

export const YieldPromoListItem = ({ deviceKey, item, onPress }: YieldPromoListItemProps) => {
    const { PercentageFormatter, NetworkNameFormatter } = useFormatters();
    const { applyStyle } = useNativeStyles();

    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    return (
        <PressableOpacity style={applyStyle(promoItemStyle)} onPress={() => onPress(item)}>
            <HStack
                flex={1}
                justifyContent="space-between"
                alignItems="center"
                paddingHorizontal="sp16"
            >
                <Box flexDirection="row" alignItems="center" flex={1}>
                    <Box marginRight="sp16">
                        <TokenIcon
                            networkSymbol={item.networkSymbol}
                            tokenSymbol={item.tokenSymbol}
                            contractAddress={item.tokenContractAddress}
                            wrappedTokenIcon="network"
                            showNetworkIcon
                        />
                    </Box>

                    <Box style={applyStyle(accountDescriptionStyle)}>
                        <Text>{item.vaultName}</Text>

                        <Text color="contentSecondary" variant="body-sm">
                            <NetworkNameFormatter value={item.networkSymbol} />
                        </Text>
                    </Box>
                </Box>

                {isDiscoveryRunning ? (
                    <BoxSkeleton width={70} height={20} />
                ) : (
                    <Box style={applyStyle(valuesContainerStyle)}>
                        {item.apy != null && (
                            <Text variant="body-md" color="contentPrimary">
                                {isApyAvailable(item.apy) ? (
                                    <Translation
                                        id="earn.apyPercentage"
                                        values={{ apy: PercentageFormatter.format(item.apy) }}
                                    />
                                ) : (
                                    <Translation id="earn.notAvailableShort" />
                                )}
                            </Text>
                        )}
                    </Box>
                )}
            </HStack>
        </PressableOpacity>
    );
};
