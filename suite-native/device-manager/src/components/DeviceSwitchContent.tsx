import React from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsAnyDeviceSelected,
    selectNumberOfDeviceInstances,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    selectHasOnlyEmptyPortfolioTracker,
} from '@suite-common/wallet-core';
import { HStack, Text } from '@suite-native/atoms';
import {
    type NativeDeviceRootState,
    selectShouldFactoryResetBeVisible,
} from '@suite-native/device';
import { Translation } from '@suite-native/intl';

import { BootloaderModeItemContent } from './BootloaderModeItemContent';
import { DeviceItemContent } from './DeviceItem/DeviceItemContent';
import { DeviceItemIcon } from './DeviceItem/DeviceItemIcon';

type DeviceSwitchContentProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceSwitchContent = ({ deviceKey }: DeviceSwitchContentProps) => {
    const isAnyDeviceSelected = useSelector(selectIsAnyDeviceSelected);
    const hasOnlyEmptyPortfolioTracker = useSelector(
        (state: AccountsRootState & DeviceRootState & DiscoveryRootState) =>
            selectHasOnlyEmptyPortfolioTracker(state, deviceKey),
    );
    const shouldFactoryResetBeVisible = useSelector((state: NativeDeviceRootState) =>
        selectShouldFactoryResetBeVisible(state, deviceKey),
    );
    const numberOfDeviceInstances = useSelector((state: DeviceRootState) =>
        selectNumberOfDeviceInstances(state, deviceKey),
    );

    // Portfolio tracker device is not selected until Connect is initialized.
    if (!isAnyDeviceSelected || hasOnlyEmptyPortfolioTracker) {
        return (
            <HStack alignItems="center">
                <DeviceItemIcon deviceKey={deviceKey} />
                <Text variant="body-md-strong">
                    <Translation id="deviceManager.defaultHeader" />
                </Text>
            </HStack>
        );
    }

    if (shouldFactoryResetBeVisible) {
        return <BootloaderModeItemContent deviceKey={deviceKey} />;
    }

    return (
        <DeviceItemContent
            deviceKey={deviceKey}
            headerTextVariant="body-md-strong"
            variant={numberOfDeviceInstances > 1 ? 'walletDetail' : 'simple'}
            isSubHeaderForceHidden={true}
        />
    );
};
