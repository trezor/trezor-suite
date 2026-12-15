import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceModel, selectDeviceName } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box, HStack, Text } from '@suite-native/atoms';
import { useNativeStyles } from '@trezor/styles-native';

import { DeviceConnectionStatus } from './DeviceItem/DeviceConnectionStatus';
import {
    DEVICE_SWITCHER_ITEM_CONTENT_HEIGHT,
    contentWrapperStyle,
    itemStyle,
} from './DeviceItem/DeviceItemContent';
import { DeviceItemIcon } from './DeviceItem/DeviceItemIcon';
import { headerStyle } from './DeviceItem/SimpleDeviceItemContent';

type BootloaderModeItemContentProps = {
    deviceKey: DeviceKey | undefined;
};

export const BootloaderModeItemContent = ({ deviceKey }: BootloaderModeItemContentProps) => {
    const { applyStyle } = useNativeStyles();

    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, deviceKey),
    );
    const deviceName = useSelector((state: DeviceRootState) => selectDeviceName(state, deviceKey));

    if (!deviceModel) return null;

    return (
        <HStack
            style={applyStyle(contentWrapperStyle, { height: DEVICE_SWITCHER_ITEM_CONTENT_HEIGHT })}
        >
            <DeviceItemIcon deviceKey={deviceKey} deviceModel={deviceModel} />
            <Box style={applyStyle(itemStyle, { isCompact: true })}>
                <Text
                    variant="body-md-strong"
                    ellipsizeMode="tail"
                    numberOfLines={1}
                    style={applyStyle(headerStyle)}
                >
                    {deviceName}
                </Text>
                <Box>
                    <DeviceConnectionStatus isConnected={false} isDeviceInBootloaderMode={true} />
                </Box>
            </Box>
        </HStack>
    );
};
