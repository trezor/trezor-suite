import { useSelector } from 'react-redux';

import {
    selectCanSwitchConnectPopupDevice,
    selectConnectPopupCall,
    selectConnectPopupCallDevice,
    selectConnectPopupDisplayDevice,
} from '@suite-common/connect-popup';
import { Box } from '@suite-native/atoms';
import { DeviceManager } from '@suite-native/device-manager';

import { canRetryConnectPopupCall } from '../utils/canRetryConnectPopupCall';

// While the call gets bound to the selected wallet, the header is the switcher of the selection.
// Otherwise it shows the wallet of the call and cannot switch it.
export const ConnectHeader = () => {
    const popupCall = useSelector(selectConnectPopupCall);
    const callDevice = useSelector(selectConnectPopupCallDevice);
    const displayDevice = useSelector(selectConnectPopupDisplayDevice);
    // A failed call is run again on another wallet only through Retry, which the screen does not
    // offer for every device error.
    const isFailedWithoutRetry =
        popupCall?.state === 'call-error' && !canRetryConnectPopupCall(popupCall);
    const canSwitchDevice = useSelector(selectCanSwitchConnectPopupDevice) && !isFailedWithoutRetry;
    const device = isFailedWithoutRetry ? callDevice : displayDevice;

    // The wallet the caller named is not found yet, or the wallet of a failed call is gone.
    if (!device) return null;

    return (
        <Box>
            <DeviceManager device={canSwitchDevice ? undefined : device} />
        </Box>
    );
};
