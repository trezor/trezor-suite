import { useSelector } from 'react-redux';

import {
    type AssetTableState,
    selectWalletAssetStakingRatio,
    selectWalletAssetUnstakingRatio,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Box, HStack } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import {
    type EarnBalanceType,
    type UnstakedEarnBalanceType,
    earnBalanceColors,
} from './earnBalance';

const balanceBarSegmentStyle = prepareNativeStyle<{ type: EarnBalanceType }>((utils, { type }) => ({
    height: utils.spacings.sp6,
    borderRadius: utils.borders.radii.r4,
    backgroundColor: utils.colors[earnBalanceColors[type]],
}));

type AssetDetailEarnBalanceBarProps = {
    assetKey: WalletAssetKey | undefined;
    deviceKey: DeviceKey | undefined;
    unstakedType: UnstakedEarnBalanceType;
};

export const AssetDetailEarnBalanceBar = ({
    assetKey,
    deviceKey,
    unstakedType,
}: AssetDetailEarnBalanceBarProps) => {
    const stakingRatio = useSelector((state: AssetTableState) =>
        selectWalletAssetStakingRatio(state, assetKey, undefined, deviceKey),
    );
    const unstakingRatio = useSelector((state: AssetTableState) =>
        selectWalletAssetUnstakingRatio(state, assetKey, undefined, deviceKey),
    );
    const { applyStyle } = useNativeStyles();
    const availableRatio = 1 - (stakingRatio ?? 0) - (unstakingRatio ?? 0);

    return (
        <HStack spacing="sp4">
            {availableRatio > 0 && (
                <Box
                    flex={availableRatio}
                    style={applyStyle(balanceBarSegmentStyle, { type: unstakedType })}
                />
            )}
            {stakingRatio !== undefined && (
                <Box
                    flex={stakingRatio}
                    style={applyStyle(balanceBarSegmentStyle, { type: 'staked' })}
                />
            )}
            {unstakingRatio !== undefined && (
                <Box
                    flex={unstakingRatio}
                    style={applyStyle(balanceBarSegmentStyle, { type: 'unstaking' })}
                />
            )}
        </HStack>
    );
};
