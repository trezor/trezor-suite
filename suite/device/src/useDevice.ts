import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey, type TrezorDevice } from '@suite-common/suite-types';

import { selectIsDeviceLocked } from './deviceSelectors';

type Result = {
    device?: TrezorDevice;
    isLocked: (ignoreDisconnectedDevice?: boolean) => boolean;
};

export const useDevice = (deviceKey: DeviceKey | undefined): Result => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDeviceLocked = useSelector(selectIsDeviceLocked);

    const isLocked = useCallback(
        (ignoreDisconnectedDevice = false) => {
            if (!device?.connected && !ignoreDisconnectedDevice) return true;
            if (isDeviceLocked) return true;

            return false;
        },
        [device, isDeviceLocked],
    );

    return {
        device,
        isLocked,
    };
};
