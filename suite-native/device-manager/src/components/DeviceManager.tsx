import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Box } from '@suite-native/atoms';

import { DeviceManagerContent } from './DeviceManagerContent';
import { DeviceSwitch } from './DeviceSwitch';
import { useDeviceManager } from '../hooks/useDeviceManager';

export const DeviceManager = () => {
    const { isDeviceManagerVisible } = useDeviceManager();
    // The device switcher shows and changes the selection, so it reads it for its content.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <Box flexDirection="row" flex={1}>
            <DeviceSwitch deviceKey={selectedDeviceKey} />
            {isDeviceManagerVisible && <DeviceManagerContent deviceKey={selectedDeviceKey} />}
        </Box>
    );
};
