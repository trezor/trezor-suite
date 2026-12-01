import { type TrezorDevice } from '@suite-common/suite-types';
import { Box } from '@suite-native/atoms';

import { DeviceManagerContent } from './DeviceManagerContent';
import { DeviceSwitch } from './DeviceSwitch';
import { useDeviceManager } from '../hooks/useDeviceManager';

type DeviceManagerProps = {
    /** A wallet to show instead of the selected one. It cannot be switched. */
    device?: TrezorDevice;
};

export const DeviceManager = ({ device }: DeviceManagerProps) => {
    const { isDeviceManagerVisible } = useDeviceManager();

    return (
        <Box flexDirection="row" flex={1}>
            <DeviceSwitch device={device} />
            {!device && isDeviceManagerVisible && <DeviceManagerContent />}
        </Box>
    );
};
