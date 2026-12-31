import { useSelector } from 'react-redux';

import {
    selectCanSwitchConnectPopupDevice,
    selectConnectPopupDisplayDevice,
} from '@suite-common/connect-popup';
import { Box } from '@suite-native/atoms';
import { DeviceManager } from '@suite-native/device-manager';

// While the call gets bound to the selected wallet, the header is the switcher of the selection.
// Otherwise it shows the wallet of the call and cannot switch it.
export const ConnectHeader = () => {
    const canSwitchDevice = useSelector(selectCanSwitchConnectPopupDevice);
    const device = useSelector(selectConnectPopupDisplayDevice);

    // The wallet the caller named is not found yet, or the wallet of a failed call is gone.
    if (!canSwitchDevice && !device) return null;

    return (
        <Box>
            <DeviceManager device={canSwitchDevice ? undefined : device} />
        </Box>
    );
};
