import React, { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    selectHasOnlyEmptyPortfolioTracker,
} from '@suite-common/wallet-core';
import { Box, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type NativeTypographyStyle } from '@trezor/theme';

import { DeviceConnectionStatus } from './DeviceConnectionStatus';

export type SimpleDeviceItemContentProps = {
    deviceKey: DeviceKey | undefined;
    isConnected: boolean;
    headerTextVariant?: NativeTypographyStyle;
    header: ReactNode;
    isDeviceInBootloader: boolean;
    isPortfolioTrackerDevice: boolean;
    isSubHeaderForceHidden: boolean;
};

export const headerStyle = prepareNativeStyle(_ => ({
    flexShrink: 1,
    overflow: 'visible',
}));

export const SimpleDeviceItemContent = React.memo(
    ({
        deviceKey,
        isConnected,
        isDeviceInBootloader,
        headerTextVariant,
        header,
        isPortfolioTrackerDevice,
        isSubHeaderForceHidden,
    }: SimpleDeviceItemContentProps) => {
        const { applyStyle } = useNativeStyles();

        const hasOnlyEmptyPortfolioTracker = useSelector(
            (state: AccountsRootState & DeviceRootState & DiscoveryRootState) =>
                selectHasOnlyEmptyPortfolioTracker(state, deviceKey),
        );

        const isPortfolioTrackerSubHeaderVisible =
            isPortfolioTrackerDevice && !hasOnlyEmptyPortfolioTracker && !isSubHeaderForceHidden;

        const isConnectionStateVisible = !isPortfolioTrackerDevice && !hasOnlyEmptyPortfolioTracker;

        return (
            <Box>
                <Text
                    variant={headerTextVariant}
                    ellipsizeMode="tail"
                    numberOfLines={1}
                    style={applyStyle(headerStyle)}
                >
                    {hasOnlyEmptyPortfolioTracker ? (
                        <Translation id="deviceManager.defaultHeader" />
                    ) : (
                        header
                    )}
                </Text>
                <Box>
                    {isPortfolioTrackerSubHeaderVisible && (
                        <Text variant="body-sm" color="contentSecondary">
                            <Translation id="deviceManager.status.portfolioTracker" />
                        </Text>
                    )}
                    {isConnectionStateVisible && (
                        <DeviceConnectionStatus
                            isConnected={isConnected}
                            isDeviceInBootloaderMode={isDeviceInBootloader}
                        />
                    )}
                </Box>
            </Box>
        );
    },
);
