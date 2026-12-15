import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, deviceActions, selectDeviceId } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useNavigationRemoveGuard } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useCloseDeviceCompromisedScreen } from './useCloseDeviceCompromisedScreen';

/**
 * Closes the Device Compromised screen after a FW check (FW authenticity, device id, invariability) failure
 * and dismisses the FW checks for the given device.
 */
export const useCloseFirmwareChecksFailScreen = (deviceKey: DeviceKey | undefined) => {
    const { dispatch } = useServices(injectDispatch);
    const currentDeviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, deviceKey),
    );
    // The check that failed is that of the device the screen opened with. Its id is kept, so that
    // a later change of the device cannot dismiss the check of another one. The id, not the key:
    // the screen must stay closable after the device entry is gone.
    const [initialDeviceId] = useState(currentDeviceId);
    const deviceId = initialDeviceId ?? currentDeviceId;
    const { handleClose: closeScreen } = useCloseDeviceCompromisedScreen(deviceKey);

    // Should always be true, but if not, fail-closed by not allowing to dismiss the failed check.
    const canClose = typeof deviceId === 'string' && deviceId.length > 0; // matches `getIsDeviceIdValid`

    // Always blocked – even when `canClose`, it can be done only by explicit CTAs, not by native navigation or automatic triggers.
    useNavigationRemoveGuard();

    const handleClose = () => {
        if (!canClose) return;
        dispatch(deviceActions.dismissFirmwareAuthenticityCheck(deviceId));
        closeScreen();
    };

    return {
        canClose,
        handleClose,
    };
};
