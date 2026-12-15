import { useSelector } from 'react-redux';

import { getEarnDeviceStatus } from '@suite-common/analytics';
import {
    type DeviceRootState,
    selectDeviceButtonRequestsByPath,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    DeviceAuthorizationStep,
    selectDeviceAuthorizationStep,
} from '@suite-native/device-authorization';

export const useEarnDeviceStatus = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const authorizationStep = useSelector(selectDeviceAuthorizationStep);
    const buttonRequests = useSelector((state: DeviceRootState) =>
        selectDeviceButtonRequestsByPath(state, device?.path),
    );
    const lastRequest = buttonRequests.at(-1);

    return getEarnDeviceStatus(device, {
        isPinRequested:
            authorizationStep === DeviceAuthorizationStep.PinRequested ||
            lastRequest?.code === 'ButtonRequest_PinEntry' ||
            lastRequest?.code === 'PinMatrixRequestType_Current',
        isPassphraseRequested:
            authorizationStep === DeviceAuthorizationStep.PassphraseRequested ||
            lastRequest?.code === 'ButtonRequest_PassphraseEntry' ||
            (lastRequest?.code === 'ButtonRequest_Other' &&
                lastRequest.name === 'passphrase_host1'),
    });
};
