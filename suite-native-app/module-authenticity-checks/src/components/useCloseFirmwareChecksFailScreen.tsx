import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    deviceActions,
    selectDeviceId,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useNavigationRemoveGuard } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useCloseDeviceCompromisedScreen } from './useCloseDeviceCompromisedScreen';

/**
 * Closes the Device Compromised screen after a FW check (FW authenticity, device id, invariability) failure
 * and dismisses the FW checks for the selected device.
 */
export const useCloseFirmwareChecksFailScreen = () => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const selectedDeviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, selectedDeviceKey),
    );
    // The check that failed is that of the device selected when the screen opened. Its id is kept,
    // so that a later change of the selection cannot dismiss the check of another device. The id,
    // not the key: the screen must stay closable after the device entry is gone.
    const [initialDeviceId] = useState(selectedDeviceId);
    const deviceId = initialDeviceId ?? selectedDeviceId;
    const { handleClose: closeScreen } = useCloseDeviceCompromisedScreen();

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
