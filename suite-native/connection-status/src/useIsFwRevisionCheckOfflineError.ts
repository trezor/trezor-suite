import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { revisionCheckErrorScenarios } from '@suite-common/firmware-authenticity';
import {
    type NativeDeviceRootState,
    selectDeviceFirmwareRevisionCheckErrorIfEnabled,
} from '@suite-native/device';

export const useIsFwRevisionCheckOfflineError = () => {
    const firmwareRevisionCheckError = useSelector((state: NativeDeviceRootState) =>
        selectDeviceFirmwareRevisionCheckErrorIfEnabled(state, selectSelectedDeviceKey(state)),
    );

    return (
        firmwareRevisionCheckError === 'cannot-perform-check-offline' &&
        // if TS throws error, it means that the aforementioned logic is no longer valid, and it should be reworked
        revisionCheckErrorScenarios[firmwareRevisionCheckError].type === 'softWarning'
    );
};
