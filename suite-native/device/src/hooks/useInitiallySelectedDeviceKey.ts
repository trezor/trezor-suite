import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';

/**
 * The key of the device that was selected when the calling component mounted. A flow that starts
 * for one device reads that device through this key until it ends, even when the selection moves
 * to another device meanwhile.
 *
 * The key names a device entry. The entry of a device that is not remembered is removed when the
 * device disconnects and a reconnect creates a new one, so flows that outlive a reconnect of such
 * a device (onboarding, wipe) read the selection instead.
 */
export const useInitiallySelectedDeviceKey = (): DeviceKey | undefined => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const [initialDeviceKey] = useState(selectedDeviceKey);

    // Nothing was selected at the mount: there is no device to keep, so follow the selection.
    return initialDeviceKey ?? selectedDeviceKey;
};
