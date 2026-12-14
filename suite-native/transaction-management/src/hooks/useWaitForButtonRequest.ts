import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceButtonRequestsCodes,
    selectDevicePath,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';

// `deviceKey` names the device that signs, whose button requests the caller waits for.
export const useWaitForButtonRequest = (
    onButtonRequest: () => void,
    deviceKey: DeviceKey | undefined,
) => {
    const [waitingForButtonRequests, setWaitingForButtonRequests] = useState(false);
    const buttonRequestCount = useSelector(
        (state: DeviceRootState) =>
            selectDeviceButtonRequestsCodes(state, selectDevicePath(state, deviceKey)).length,
    );

    useEffect(() => {
        if (buttonRequestCount > 0 && waitingForButtonRequests) {
            setWaitingForButtonRequests(false);
            onButtonRequest();
        }
    }, [buttonRequestCount, onButtonRequest, waitingForButtonRequests]);

    return useCallback(() => {
        setWaitingForButtonRequests(true);
    }, []);
};
