import { useSelector } from 'react-redux';

import { revisionCheckErrorScenarios } from '@suite-common/firmware-authenticity';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type NativeDeviceRootState,
    selectDeviceFirmwareRevisionCheckErrorIfEnabled,
} from '@suite-native/device';

export const useIsFwRevisionCheckOfflineError = (deviceKey: DeviceKey | undefined) => {
    const firmwareRevisionCheckError = useSelector((state: NativeDeviceRootState) =>
        selectDeviceFirmwareRevisionCheckErrorIfEnabled(state, deviceKey),
    );

    return (
        firmwareRevisionCheckError === 'cannot-perform-check-offline' &&
        // if TS throws error, it means that the aforementioned logic is no longer valid, and it should be reworked
        revisionCheckErrorScenarios[firmwareRevisionCheckError].type === 'softWarning'
    );
};
